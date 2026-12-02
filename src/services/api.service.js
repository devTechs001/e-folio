// API Service for Frontend-Backend Communication

// Same-origin relative default: browser-facing code must never call
// localhost (the preview browser is not the sandbox). In production
// VITE_API_URL is an absolute backend URL and still takes precedence.
const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';
const DEFAULT_TIMEOUT_MS = 15000;

class ApiService {
    constructor() {
        this.baseURL = API_BASE_URL;
        // De-duplicate identical in-flight GETs: dashboard widgets frequently
        // request the same resource on mount, which doubled backend load.
        this.inflight = new Map();
    }

    // Helper method to get auth headers
    getHeaders() {
        const token = this.getToken();
        return {
            'Content-Type': 'application/json',
            ...(token && { 'Authorization': `Bearer ${token}` })
        };
    }

    // Helper method to get token
    getToken() {
        return localStorage.getItem('token');
    }

    // Generic request method
    async request(endpoint, options = {}) {
        const { timeout, signal, params, ...fetchOptions } = options;
        const method = (fetchOptions.method || 'GET').toUpperCase();
        // Callers legitimately pass `{ params }`; previously that object was
        // forwarded to fetch() and the filters never reached the server.
        let url = endpoint;
        if (params && typeof params === 'object') {
            const query = new URLSearchParams();
            for (const [name, value] of Object.entries(params)) {
                if (value !== undefined && value !== null && value !== '') query.set(name, String(value));
            }
            const qs = query.toString();
            if (qs) url += `${url.includes('?') ? '&' : '?'}${qs}`;
        }
        const key = `${method}:${url}`;
        const dedupe = method === 'GET' && !signal;

        if (dedupe && this.inflight.has(key)) {
            return this.inflight.get(key);
        }

        const controller = new AbortController();
        // A hung backend request used to leave dashboard widgets spinning
        // forever with no fallback. Always bound the wait.
        const timer = setTimeout(() => controller.abort(), timeout || DEFAULT_TIMEOUT_MS);

        const run = async () => {
            try {
                const headers = {
                    ...this.getHeaders(),
                    ...fetchOptions.headers
                };

                // Let the browser set the multipart boundary for FormData uploads
                if (typeof FormData !== 'undefined' && fetchOptions.body instanceof FormData) {
                    delete headers['Content-Type'];
                }

                const response = await fetch(`${this.baseURL}${url}`, {
                    ...fetchOptions,
                    headers,
                    signal: signal || controller.signal
                });

                // Technical messages below are INTERNAL / DEV-ONLY. Public
                // pages must never render them: loadPublicSection() catches
                // them, records them via recordDevIssue() for the dev
                // diagnostics panel, and serves the saved local copy instead.
                // Check if response is HTML (indicates error page)
                const contentType = response.headers.get('content-type');
                if (contentType && contentType.includes('text/html')) {
                    throw new Error(`Server returned an HTML error page (${response.status}) for ${url}`);
                }

                // Some error responses have no JSON body at all.
                let data = {};
                try {
                    data = await response.json();
                } catch (parseError) {
                    if (!response.ok) data = { message: `Request failed with status ${response.status}` };
                }

                if (!response.ok) {
                    throw new Error(data.message || `Request failed with status ${response.status}`);
                }

                return data;
            } catch (error) {
                if (error.name === 'AbortError' || error.name === 'TimeoutError') {
                    throw new Error(`Request timed out after ${timeout || DEFAULT_TIMEOUT_MS}ms. Please try again.`);
                }
                if (error.message.includes('Failed to fetch') || error.message.toLowerCase().includes('network')) {
                    throw new Error('Unable to connect to the server. Please ensure the backend is running.');
                }
                throw error;
            } finally {
                clearTimeout(timer);
            }
        };

        const promise = run();
        if (dedupe) {
            this.inflight.set(key, promise);
            const release = () => {
                if (this.inflight.get(key) === promise) this.inflight.delete(key);
            };
            promise.then(release, release);
        }
        return promise;
    }

    // Auth APIs
    async login(email, password) {
        return this.request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
    }

    // Private owner sign-in. Separate endpoint so a user credential can never
    // be exchanged for an owner session (and vice versa).
    async ownerLogin(email, password) {
        return this.request('/auth/login/owner', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
    }

    async collaboratorLogin(email, password, accessCode) {
        return this.request('/auth/login/collaborator', {
            method: 'POST',
            body: JSON.stringify({ email, password, accessCode })
        });
    }

    async register(userData) {
        return this.request('/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
    }

    async googleSignIn(credential, username) {
        return this.request('/auth/google', {
            method: 'POST',
            body: JSON.stringify({ credential, username })
        });
    }

    async verifyToken() {
        return this.request('/auth/verify');
    }

    // Skills APIs
    async getSkills() {
        return this.request('/skills');
    }

    async addSkill(skillData) {
        return this.request('/skills', {
            method: 'POST',
            body: JSON.stringify(skillData)
        });
    }

    async updateSkill(id, skillData) {
        return this.request(`/skills/${id}`, {
            method: 'PUT',
            body: JSON.stringify(skillData)
        });
    }

    async deleteSkill(id) {
        return this.request(`/skills/${id}`, {
            method: 'DELETE'
        });
    }

    // Projects APIs
    async getProjects() {
        try {
            const response = await this.request('/projects');
            if (response.success && Array.isArray(response.data)) {
                // Process images for all projects
                response.data = response.data.map(project => this.processProjectImages(project));
            }
            return response;
        } catch (error) {
            console.error('Error fetching projects:', error);
            return { success: false, data: [], message: error.message };
        }
    }

    async getProject(id) {
        try {
            const response = await this.request(`/projects/${id}`);
            if (response.success && response.data) {
                response.data = this.processProjectImages(response.data);
            }
            return response;
        } catch (error) {
            console.error('Error fetching project:', error);
            return { success: false, data: null, message: error.message };
        }
    }

    // Helper method to process project images consistently
    processProjectImages = (project) => {
        // Handle various image field names - according to component expectations
        // The component looks for imageUrl and images[0].url
        
        if (project.imageUrl) {
            // If it's just an image URL string, process it
            project.imageUrl = this.processImageUrl(project.imageUrl, '/placeholder-project.jpg');
        } else if (project.thumbnail) {
            project.imageUrl = this.processImageUrl(project.thumbnail, '/placeholder-project.jpg');
        } else if (project.image) {
            project.imageUrl = this.processImageUrl(project.image, '/placeholder-project.jpg');
        } else if (project.images && project.images.length > 0) {
            // If images exists as array, use first one for imageUrl
            project.imageUrl = this.processImageUrl(
                project.images[0].url || project.images[0], 
                '/placeholder-project.jpg'
            );
        } else {
            project.imageUrl = '/placeholder-project.jpg';
        }
        
        // Process gallery images array for multiple images
        if (project.images && Array.isArray(project.images)) {
            if (typeof project.images[0] === 'string' || typeof project.images[0] === 'object') {
                project.images = project.images.map(img => {
                    if (typeof img === 'string') {
                        // If image is just a URL string
                        return { url: this.processImageUrl(img, '/placeholder-project.jpg') };
                    } else if (typeof img === 'object' && img.url) {
                        // If image is an object with url property
                        return { ...img, url: this.processImageUrl(img.url, '/placeholder-project.jpg') };
                    } else {
                        // Fallback
                        return { url: '/placeholder-project.jpg' };
                    }
                });
            }
        } else if (project.imageUrl) {
            // If there's no images array but there is an imageUrl, create one
            project.images = [{ url: project.imageUrl }];
        } else {
            project.images = [{ url: '/placeholder-project.jpg' }];
        }
        
        // Handle other potential image fields
        if (project.coverImage) {
            project.coverImage = this.processImageUrl(project.coverImage, '/placeholder-project.jpg');
        }
        if (project.gallery && Array.isArray(project.gallery)) {
            project.gallery = project.gallery.map(img => 
                this.processImageUrl(img, '/placeholder-project.jpg')
            );
        }
        
        return project;
    };

    async createProject(projectData) {
        return this.request('/projects', {
            method: 'POST',
            body: JSON.stringify(projectData)
        });
    }

    async updateProject(id, projectData) {
        return this.request(`/projects/${id}`, {
            method: 'PUT',
            body: JSON.stringify(projectData)
        });
    }

    async deleteProject(id) {
        return this.request(`/projects/${id}`, {
            method: 'DELETE'
        });
    }

    // ---------------------------------------------------------------------
    // Lab APIs (Phase 42)
    //
    // The Lab is a separate module backed by its own collection and its own
    // endpoints. Nothing below can read or write a portfolio project, so the
    // two dashboards can no longer interfere with each other.
    // ---------------------------------------------------------------------

    async getLabEntries() {
        try {
            const response = await this.request('/lab');
            if (response.success && Array.isArray(response.experiments)) {
                response.experiments = response.experiments.map(e => this.processProjectImages(e));
            }
            return response;
        } catch (error) {
            console.error('Error fetching lab entries:', error);
            return { success: false, experiments: [], message: error.message };
        }
    }

    async getLabStats() {
        try {
            return await this.request('/lab/stats');
        } catch (error) {
            console.error('Error fetching lab stats:', error);
            return { success: false, message: error.message };
        }
    }

    async createLabEntry(payload) {
        return this.request('/lab', {
            method: 'POST',
            body: JSON.stringify(payload)
        });
    }

    async updateLabEntry(id, payload) {
        return this.request(`/lab/${id}`, {
            method: 'PUT',
            body: JSON.stringify(payload)
        });
    }

    /**
     * Phase 47 — upload a real image file as a Lab card poster.
     * FormData goes through untouched; the client sets the multipart boundary.
     */
    async uploadLabPoster(id, file) {
        if (!file) throw new Error('Choose an image first');
        const form = new FormData();
        form.append('image', file);
        return this.request(`/lab/${id}/poster`, {
            method: 'POST',
            body: form,
            timeout: 60000
        });
    }

    async deleteLabEntry(id) {
        return this.request(`/lab/${id}`, {
            method: 'DELETE'
        });
    }

    async viewLabEntry(id) {
        return this.request(`/lab/${id}/view`, { method: 'POST' });
    }

    async likeLabEntry(id) {
        return this.request(`/lab/${id}/like`, { method: 'POST' });
    }

    // Project interaction APIs
    async likeProject(projectId) {
        return this.request(`/projects/${projectId}/like`, {
            method: 'POST'
        });
    }

    async unlikeProject(projectId) {
        return this.request(`/projects/${projectId}/unlike`, {
            method: 'POST'
        });
    }

    async viewProject(projectId) {
        return this.request(`/projects/${projectId}/view`, {
            method: 'POST'
        });
    }

    async shareProject(projectId, platform) {
        return this.request(`/projects/${projectId}/share`, {
            method: 'POST',
            body: JSON.stringify({ platform })
        });
    }

    async getProjectStats(projectId) {
        return this.request(`/projects/${projectId}/stats`);
    }

    async toggleFavoriteProject(projectId) {
        return this.request(`/projects/${projectId}/favorite`, {
            method: 'POST'
        });
    }

    async getFavoriteProjects() {
        return this.request('/projects/favorites');
    }

    // Webhooks APIs — the settings controller persists these in MongoDB
    // (WebHook model). The older /api/webhooks controller keeps an in-memory
    // array, so the dashboard must not use it for owner settings.
    async getWebhooks() {
        return this.request('/settings/webhooks');
    }

    async createWebhook(webhookData) {
        return this.request('/settings/webhooks', {
            method: 'POST',
            body: JSON.stringify(webhookData)
        });
    }

    async deleteWebhook(id) {
        return this.request(`/settings/webhooks/${id}`, {
            method: 'DELETE'
        });
    }

    // The DB-backed settings API has no update/test endpoints. Fail honestly
    // instead of silently falling back to the legacy in-memory webhook store.
    async updateWebhook() {
        return { success: false, message: 'Webhook updates are not available on the settings API' };
    }

    async testWebhook() {
        return { success: false, message: 'Webhook tests are not available on the settings API' };
    }

    // Collaboration APIs
    async submitCollaborationRequest(requestData) {
        return this.request('/collaboration-requests/submit', {
            method: 'POST',
            body: JSON.stringify(requestData)
        });
    }

    async uploadCollaborationFile(formData, config) {
        try {
            return await this.request('/collaboration-requests/upload', {
                method: 'POST',
                body: formData,
                headers: {},
                ...config
            });
        } catch (error) {
            console.error('File upload failed:', error);
            throw error;
        }
    }


    async approveRequest(requestId, data = {}) {
        return this.request(`/collaboration/requests/${requestId}/approve`, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async rejectRequest(requestId, data = {}) {
        return this.request(`/collaboration/requests/${requestId}/reject`, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }


    async getRequestDetails(requestId) {
        return this.request(`/collaboration/requests/${requestId}`);
    }

    async addRequestNote(requestId, note) {
        return this.request(`/collaboration/requests/${requestId}/notes`, {
            method: 'POST',
            body: JSON.stringify({ note })
        });
    }

    async archiveRequest(requestId) {
        return this.request(`/collaboration/requests/${requestId}/archive`, {
            method: 'POST'
        });
    }

    async bulkApproveRequests(requestIds) {
        return this.request('/collaboration/requests/bulk/approve', {
            method: 'POST',
            body: JSON.stringify({ requestIds })
        });
    }

    async bulkRejectRequests(requestIds) {
        return this.request('/collaboration/requests/bulk/reject', {
            method: 'POST',
            body: JSON.stringify({ requestIds })
        });
    }

    async exportRequests(filters = {}) {
        return this.request('/collaboration/export?' + new URLSearchParams(filters));
    }

    async getCollaborators() {
        return this.request('/collaboration/collaborators');
    }

    async getPendingInvites() {
        return this.request('/collaboration/invites/pending');
    }

    async getCollaboratorActivity() {
        return this.request('/collaboration/activity');
    }

    // Analytics APIs
    async trackVisitor(data) {
        return this.request('/analytics/track', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async getAnalytics() {
        return this.request('/analytics');
    }

    // AI APIs
    async generateContent(prompt, type, context = {}) {
        return this.request('/ai/chat', {
            method: 'POST',
            body: JSON.stringify({ message: prompt, type, context })
        });
    }

    async improveContent(content, instructions = '') {
        return this.request('/ai/chat', {
            method: 'POST',
            body: JSON.stringify({ message: `Improve this content: ${content}. Instructions: ${instructions}`, type: 'improve' })
        });
    }

    async getSuggestions(category, current = []) {
        return this.request('/ai/chat', {
            method: 'POST',
            body: JSON.stringify({ message: `Provide suggestions for ${category}. Current items: ${current.join(', ')}`, type: 'suggestions' })
        });
    }

    async analyzeContent(content, type) {
        return this.request('/ai/moderate', {
            method: 'POST',
            body: JSON.stringify({ content, type })
        });
    }

    async generateCode(description, language = 'javascript') {
        return this.request('/ai/chat', {
            method: 'POST',
            body: JSON.stringify({ message: `Generate ${language} code for: ${description}`, type: 'code' })
        });
    }

    // Chat APIs
    async getMessages(room, limit = 50, before = null) {
        const query = new URLSearchParams({ limit, ...(before && { before }) });
        return this.request(`/chat/rooms/${room}/messages?${query}`);
    }

    async getRooms() {
        return this.request('/chat/rooms');
    }

    async sendMessage(messageData) {
        return this.request('/chat/messages', {
            method: 'POST',
            body: JSON.stringify(messageData)
        });
    }

    async uploadChatFile(formData) {
        return this.request('/chat/upload', {
            method: 'POST',
            body: formData,
            headers: {}
        });
    }

    // Profile methods
    async getProfile() {
        return this.request('/profile');
    }

    async updateProfile(formData) {
        return this.request('/profile', {
            method: 'PUT',
            body: formData,
            headers: {
                // Don't set Content-Type for FormData, browser will set it with boundary
            }
        });
    }

    async getProfileStats() {
        return this.request('/profile/stats');
    }

    async getRecentActivity(limit = 10) {
        try {
            return await this.request(`/profile/activity?limit=${limit}`);
        } catch (error) {
            console.warn('Recent activity unavailable');
            return { success: false, message: 'Failed to fetch recent activity' };
        }
    }

    async getTopProjects(limit = 4) {
        return this.request(`/profile/projects/top?limit=${limit}`);
    }

    async getUserSkills() {
        return this.request('/profile/skills');
    }

    async getCertifications() {
        return this.request('/profile/certifications');
    }

    async getWorkExperience() {
        return this.request('/profile/experience');
    }

    async getLanguages() {
        return this.request('/profile/languages');
    }

    async exportResume(format) {
        return this.request(`/profile/export/${format}`);
    }

    async getPublicProfile(username) {
        return this.request(`/profile/public/${username}`);
    }

    // Dashboard APIs
    async getDashboardStats() {
        try {
            return await this.request('/dashboard/stats');
        } catch (error) {
            console.warn('Dashboard stats unavailable');
            return {
                success: false,
                message: 'Failed to fetch dashboard stats'
            };
        }
    }

    async getRecentProjects(limit = 5) {
        try {
            return await this.request(`/dashboard/projects/recent?limit=${limit}`);
        } catch (error) {
            console.warn('Recent projects unavailable');
            return { success: false, message: 'Failed to fetch recent projects' };
        }
    }

    async getPerformanceData(period = '7d') {
        try {
            return await this.request(`/dashboard/performance?period=${period}`);
        } catch (error) {
            console.warn('Performance data unavailable');
            return { success: false, message: 'Failed to fetch performance data' };
        }
    }

    async getQuickStats() {
        try {
            return await this.request('/dashboard/quick-stats');
        } catch (error) {
            console.warn('Quick stats unavailable');
            return { success: false, message: 'Failed to fetch quick stats' };
        }
    }

    async getUpcomingEvents() {
        try {
            return await this.request('/dashboard/events/upcoming');
        } catch (error) {
            console.warn('Upcoming events unavailable');
            return { success: false, message: 'Failed to fetch upcoming events' };
        }
    }

    async getTasks() {
        try {
            return await this.request('/dashboard/tasks');
        } catch (error) {
            console.warn('Tasks unavailable');
            return { success: false, message: 'Failed to fetch tasks' };
        }
    }

    async getNotifications(limit = 10) {
        try {
            return await this.request(`/dashboard/notifications?limit=${limit}`);
        } catch (error) {
            console.warn('Notifications unavailable');
            return { success: false, message: 'Failed to fetch notifications' };
        }
    }

    async getTopSkills(limit = 5) {
        try {
            return await this.request(`/dashboard/skills/top?limit=${limit}`);
        } catch (error) {
            console.warn('Top skills unavailable');
            return { success: false, message: 'Failed to fetch top skills' };
        }
    }

    async getDeviceStats() {
        try {
            return await this.request('/dashboard/devices');
        } catch (error) {
            console.warn('Device stats unavailable');
            return { success: false, message: 'Failed to fetch device stats' };
        }
    }

    async updateTask(taskId, data) {
        try {
            return await this.request(`/dashboard/tasks/${taskId}`, {
                method: 'PUT',
                body: JSON.stringify(data)
            });
        } catch (error) {
            console.warn('Update task failed');
            return { success: false, message: 'Failed to update task' };
        }
    }

    async dismissNotification(notificationId) {
        try {
            return await this.request(`/notifications/${notificationId}/dismiss`, {
                method: 'POST'
            });
        } catch (error) {
            console.warn('Dismiss notification failed');
            return { success: false, message: 'Failed to dismiss notification' };
        }
    }

    async connectToDashboard() {
        // This is handled by Socket.io, no API call needed
        return { success: true };
    }


    // Media APIs
    async uploadMedia(formData) {
        return this.request('/media/files/upload', {
            method: 'POST',
            body: formData,
            headers: {}
        });
    }

    async getMedia(filters = {}) {
        const query = new URLSearchParams(filters);
        return this.request(`/media/files?${query}`);
    }

    async deleteMedia(id) {
        return this.request('/media/files', {
            method: 'DELETE',
            body: JSON.stringify({ fileIds: [id] })
        });
    }

    // Contact Form API
    async sendContactMessage(formData) {
        return this.request('/contact/send', {
            method: 'POST',
            body: JSON.stringify(formData)
        });
    }

    // Email APIs
    async getEmails(filters = {}) {
        const query = new URLSearchParams(filters);
        return this.request(`/email?${query}`);
    }


    async sendEmail(emailData) {
        return this.request('/email/send', {
            method: 'POST',
            body: JSON.stringify(emailData)
        });
    }

    async deleteEmail(id) {
        return this.request(`/email/${id}`, {
            method: 'DELETE'
        });
    }




    // Education APIs
    async getEducation() {
        return this.request('/public/education');
    }

    async addEducation(educationData) {
        return this.request('/education', {
            method: 'POST',
            body: JSON.stringify(educationData)
        });
    }

    async updateEducation(id, educationData) {
        return this.request(`/education/${id}`, {
            method: 'PUT',
            body: JSON.stringify(educationData)
        });
    }

    async deleteEducation(id) {
        return this.request(`/education/${id}`, {
            method: 'DELETE'
        });
    }

    // Interests (hobbies) APIs
    //
    // The dashboard used to read the *public* endpoint, which cannot show
    // hidden hobbies and never returns ordering. It now reads the owner list;
    // the public page keeps using `/public/interests` through publicContent.
    async getInterests(params) {
        return this.request('/interests', { params });
    }

    async getPublicInterests() {
        return this.request('/public/interests');
    }

    async getInterestStats() {
        return this.request('/interests/stats');
    }

    async addInterest(interestData) {
        return this.request('/interests', {
            method: 'POST',
            body: JSON.stringify(interestData)
        });
    }

    async updateInterest(id, interestData) {
        return this.request(`/interests/${id}`, {
            method: 'PUT',
            body: JSON.stringify(interestData)
        });
    }

    async deleteInterest(id) {
        return this.request(`/interests/${id}`, {
            method: 'DELETE'
        });
    }

    async setInterestVisibility(id, visible) {
        return this.request(`/interests/${id}/visibility`, {
            method: 'PATCH',
            body: JSON.stringify({ visible: Boolean(visible) })
        });
    }

    async reorderInterests(items) {
        return this.request('/interests/reorder', {
            method: 'POST',
            body: JSON.stringify({ items })
        });
    }

    async exportInterests() {
        return this.request('/interests/export');
    }

    async importInterests(hobbies) {
        return this.request('/interests/import', {
            method: 'POST',
            body: JSON.stringify({ hobbies })
        });
    }

    // Skill Analytics APIs
    async getSkillAnalytics() {
        return this.request('/skills/analytics');
    }

    async getSkillGroups() {
        return this.request('/skills/groups');
    }

    // Reviews APIs
    async getReviews(params = {}) {
        const query = new URLSearchParams();
        Object.entries(params).forEach(([k, v]) => {
            if (v !== undefined && v !== null && v !== '') query.set(k, v);
        });
        const qs = query.toString();
        return this.request(`/reviews${qs ? `?${qs}` : ''}`);
    }

    async approveReview(id) {
        return this.request(`/reviews/${id}/approve`, {
            method: 'POST'
        });
    }

    async deleteReview(id) {
        return this.request(`/reviews/${id}`, {
            method: 'DELETE'
        });
    }

    // Settings APIs
    async getSettings() {
        return this.request('/settings');
    }

    async updateSettings(settings) {
        const formData = new FormData();
        formData.append('settings', JSON.stringify(settings));
        return this.request('/settings', {
            method: 'PUT',
            body: formData
        });
    }

    // Collaborators APIs
    async getCollaboratorsList(params = {}) {
        const query = new URLSearchParams(params);
        return this.request(`/collaborators?${query}`);
    }

    async getCollaboratorStats() {
        return this.request('/collaborators/stats');
    }

    async inviteCollaborator(data) {
        return this.request('/collaborators/invite', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }


    async updateCollaboratorRole(id, role) {
        return this.request(`/collaborators/${id}/role`, {
            method: 'PUT',
            body: JSON.stringify({ role })
        });
    }

    // Collaboration Requests APIs
    async getCollaborationRequestsList(params = {}) {
        const query = new URLSearchParams(params);
        return this.request(`/collaboration/requests?${query}`);
    }

    async approveCollaborationRequest(id) {
        return this.request(`/collaboration/requests/${id}/approve`, {
            method: 'POST'
        });
    }

    async rejectCollaborationRequest(id) {
        return this.request(`/collaboration/requests/${id}/reject`, {
            method: 'POST'
        });
    }

    // Media Manager APIs
    async getMediaFiles(params = {}) {
        const query = new URLSearchParams(params);
        return this.request(`/media/files?${query}`);
    }

    async getFolders(params = {}) {
        const query = new URLSearchParams(params);
        return this.request(`/media/folders?${query}`);
    }

    async uploadFile(formData, onUploadProgress = null) {
        return this.request('/media/files/upload', {
            method: 'POST',
            body: formData,
            headers: {},
            onUploadProgress // Note: This might need special handling for fetch API
        });
    }

    async deleteFiles(fileIds) {
        return this.request('/media/files', {
            method: 'DELETE',
            body: JSON.stringify({ fileIds })
        });
    }

    async downloadFile(fileId) {
        // For download, we may need to return the actual file blob rather than json
        const response = await fetch(`${this.baseURL}/media/files/${fileId}/download`, {
            headers: this.getHeaders()
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Download failed');
        }
        
        return response.blob();
    }

    async createFolder(folderData) {
        return this.request('/media/folders', {
            method: 'POST',
            body: JSON.stringify(folderData)
        });
    }

    async renameFile(fileId, newName) {
        return this.request(`/media/files/${fileId}/rename`, {
            method: 'PUT',
            body: JSON.stringify({ newName })
        });
    }

    async shareFile(fileId, settings) {
        return this.request(`/media/files/${fileId}/share`, {
            method: 'POST',
            body: JSON.stringify(settings)
        });
    }

    async uploadMediaFile(formData) {
        return this.request('/media/files/upload', {
            method: 'POST',
            body: formData,
            headers: {}
        });
    }

    async deleteMediaFiles(fileIds) {
        return this.request('/media/files', {
            method: 'DELETE',
            body: JSON.stringify({ fileIds })
        });
    }

    async getMediaFolders() {
        return this.request('/media/folders');
    }

    async createMediaFolder(name, parentId = null) {
        return this.request('/media/folders', {
            method: 'POST',
            body: JSON.stringify({ name, parentId })
        });
    }

    async getStorageInfo() {
        try {
            return await this.request('/media/storage');
        } catch (error) {
            console.warn('Media storage API unavailable');
            return { success: false, data: null, message: error.message };
        }
    }

    // Email Manager APIs
    async getEmailsList(params = {}) {
        const query = new URLSearchParams(params);
        return this.request(`/email?${query}`);
    }

    async getEmailById(id) {
        return this.request(`/email/${id}`);
    }

    async sendEmailMessage(emailData) {
        return this.request('/email/send', {
            method: 'POST',
            body: JSON.stringify(emailData)
        });
    }

    async replyToEmail(id, replyData) {
        return this.request(`/email/${id}/reply`, {
            method: 'POST',
            body: JSON.stringify(replyData)
        });
    }

    async markEmailAsRead(id) {
        return this.request(`/email/${id}/read`, {
            method: 'POST'
        });
    }

    async deleteEmails(ids) {
        return this.request('/email/bulk', {
            method: 'DELETE',
            body: JSON.stringify({ ids })
        });
    }

    async getEmailStats() {
        return this.request('/email/stats');
    }

    async getQuickResponses() {
        return this.request('/email/quick-responses/all');
    }

    // Learning Center APIs
    async getTutorials(params = {}) {
        const query = new URLSearchParams(params);
        return this.request(`/learning/tutorials?${query}`);
    }

    async getVideos(params = {}) {
        const query = new URLSearchParams(params);
        return this.request(`/learning/videos?${query}`);
    }

    // Reviews Manager APIs (Note: These endpoints may not be fully implemented in backend)
    async getReviewsList(params = {}) {
        const query = new URLSearchParams(params);
        // Using the same endpoint as getReviews since backend reviews route may handle filtering
        return this.request(`/reviews?${query}`);
    }

    async createReview(reviewData) {
        // Use public endpoint for unauthenticated users
        const endpoint = '/reviews/submit';
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(reviewData)
        });
    }

    async getPublicReviews(params = {}) {
        const query = new URLSearchParams(params);
        return this.request(`/reviews/public?${query}`);
    }

    async uploadReviewAttachment(file) {
        const formData = new FormData();
        formData.append('file', file);
        
        return fetch(`${this.baseURL}/reviews/upload-attachment`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.getToken()}`
            },
            body: formData
        }).then(res => res.json());
    }

    async updateReview(id, reviewData) {
        // This endpoint may not be implemented in backend yet
        return this.request(`/reviews/${id}`, {
            method: 'PUT',
            body: JSON.stringify(reviewData)
        });
    }

    async moderateReview(id, data = {}) {
        return this.request(`/reviews/${id}/approve`, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async bulkModerateReviews(ids, status) {
        return this.request('/reviews/bulk/moderate', {
            method: 'POST',
            body: JSON.stringify({ ids, status })
        });
    }

    async bulkDeleteReviews(ids) {
        return this.request('/reviews/bulk/delete', {
            method: 'POST',
            body: JSON.stringify({ ids })
        });
    }

    async likeReview(id) {
        return this.request(`/reviews/${id}/like`, {
            method: 'POST'
        });
    }

    async unlikeReview(id) {
        return this.request(`/reviews/${id}/like`, {
            method: 'DELETE'
        });
    }

    // Workspace APIs
    async createWorkspace(workspaceData) {
        return this.request('/workspace', {
            method: 'POST',
            body: JSON.stringify(workspaceData)
        });
    }

    async getWorkspaces(params = {}) {
        const query = new URLSearchParams(params);
        return this.request(`/workspace?${query}`);
    }

    async getWorkspaceById(workspaceId) {
        return this.request(`/workspace/${workspaceId}`);
    }

    async getCollaboratorWorkspaces() {
        return this.request('/workspace/my-collaborations');
    }

    async addCollaborator(workspaceId, collaboratorData) {
        return this.request(`/workspace/${workspaceId}/collaborators`, {
            method: 'POST',
            body: JSON.stringify(collaboratorData)
        });
    }

    async removeCollaborator(workspaceId, collaboratorId) {
        return this.request(`/workspace/${workspaceId}/collaborators/${collaboratorId}`, {
            method: 'DELETE'
        });
    }

    async updateCollaboratorPermissions(workspaceId, collaboratorId, permissions) {
        return this.request(`/workspace/${workspaceId}/collaborators/${collaboratorId}/permissions`, {
            method: 'PUT',
            body: JSON.stringify(permissions)
        });
    }

    async addTask(workspaceId, taskData) {
        return this.request(`/workspace/${workspaceId}/tasks`, {
            method: 'POST',
            body: JSON.stringify(taskData)
        });
    }

    async updateTaskStatus(workspaceId, taskId, status) {
        return this.request(`/workspace/${workspaceId}/tasks/${taskId}/status`, {
            method: 'PUT',
            body: JSON.stringify({ status })
        });
    }

    async updateWorkspaceSettings(workspaceId, settings) {
        return this.request(`/workspace/${workspaceId}/settings`, {
            method: 'PUT',
            body: JSON.stringify(settings)
        });
    }

    async archiveWorkspace(workspaceId) {
        return this.request(`/workspace/${workspaceId}/archive`, {
            method: 'PUT'
        });
    }

    async deleteWorkspace(workspaceId) {
        return this.request(`/workspace/${workspaceId}`, {
            method: 'DELETE'
        });
    }

    async getWorkspaceAnalytics(workspaceId) {
        return this.request(`/workspace/${workspaceId}/analytics`);
    }

    async getWorkspaceMessages(workspaceId) {
        try {
            return await this.request(`/workspace/${workspaceId}/messages`);
        } catch (error) {
            console.warn('Workspace messages unavailable');
            return { success: false, message: 'Failed to load messages' };
        }
    }

    async sendWorkspaceMessage(workspaceId, content) {
        return this.request(`/workspace/${workspaceId}/messages`, {
            method: 'POST',
            body: JSON.stringify({ content })
        });
    }

    async addWorkspaceResource(workspaceId, resourceData) {
        return this.request(`/workspace/${workspaceId}/resources`, {
            method: 'POST',
            body: JSON.stringify(resourceData)
        });
    }

    async deleteWorkspaceResource(workspaceId, resourceId) {
        return this.request(`/workspace/${workspaceId}/resources/${resourceId}`, {
            method: 'DELETE'
        });
    }

    async getWorkspaceCommits(workspaceId) {
        try {
            return await this.request(`/workspace/${workspaceId}/commits`);
        } catch (error) {
            console.warn('Workspace commits unavailable');
            return { success: false, message: 'Failed to load commits' };
        }
    }

    async addWorkspaceCommit(workspaceId, commitData) {
        return this.request(`/workspace/${workspaceId}/commits`, {
            method: 'POST',
            body: JSON.stringify(commitData)
        });
    }

    async getWorkspaceBuilds(workspaceId) {
        try {
            return await this.request(`/workspace/${workspaceId}/builds`);
        } catch (error) {
            console.warn('Workspace builds unavailable');
            return { success: false, message: 'Failed to load builds' };
        }
    }

    async triggerWorkspaceBuild(workspaceId, buildData = {}) {
        return this.request(`/workspace/${workspaceId}/builds`, {
            method: 'POST',
            body: JSON.stringify(buildData)
        });
    }

    async updateWorkspaceBuild(workspaceId, buildId, updateData = {}) {
        return this.request(`/workspace/${workspaceId}/builds/${buildId}`, {
            method: 'PUT',
            body: JSON.stringify(updateData)
        });
    }

    // Learning Center APIs
    async getLearningVideos(params = {}) {
        const query = new URLSearchParams(params);
        return this.request(`/learning/videos?${query}`);
    }

    async getLearningTutorials(params = {}) {
        const query = new URLSearchParams(params);
        return this.request(`/learning/tutorials?${query}`);
    }

    async getFAQs(params = {}) {
        const query = new URLSearchParams(params);
        return this.request(`/learning/faqs?${query}`);
    }

    async getLearningProgress() {
        return this.request('/learning/progress');
    }

    async updateLearningProgress(data) {
        return this.request('/learning/progress', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async getLearningStats() {
        return this.request('/learning/stats');
    }

    // AI Assistant APIs
    async getAIConversations() {
        return this.request('/ai/conversations');
    }

    async createAIConversation(data) {
        return this.request('/ai/conversations', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async sendAIMessage(conversationId, message) {
        return this.request(`/ai/conversations/${conversationId}/messages`, {
            method: 'POST',
            body: JSON.stringify({ message })
        });
    }

    async getAIStats() {
        return this.request('/ai/stats');
    }

    // AI Tracking APIs
    async getRealtimeAnalytics(params = {}) {
        return this.request('/tracking/analytics/realtime', { params });
    }



    async getBehaviorPatterns() {
        return this.request('/tracking/patterns');
    }

    async getPredictiveAnalytics() {
        return this.request('/tracking/predictive');
    }

    // Visitors Analytics APIs
    async getVisitorAnalytics(params = {}) {
        const query = new URLSearchParams(params);
        return this.request(`/analytics?${query}`);
    }

    async getVisitorDetails(id) {
        try {
            return await this.request(`/analytics/visitors/${id}`);
        } catch (error) {
            console.warn('getVisitorDetails unavailable');
            return { success: false, message: error.message };
        }
    }

    // Settings APIs (Enhanced)
    async getUserSettings() {
        return this.request('/settings');
    }

    async updateUserSettings(formData) {
        return this.request('/settings', {
            method: 'PUT',
            body: formData
        });
    }

    async changePassword(data) {
        return this.request('/settings/password/change', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    // Two-factor authentication (RFC 6238 TOTP)
    async enable2FA() {
        return this.request('/settings/2fa/enable', { method: 'POST' });
    }

    async verify2FA(token) {
        return this.request('/settings/2fa/verify', {
            method: 'POST',
            body: JSON.stringify({ token })
        });
    }

    async disable2FA(password, token) {
        return this.request('/settings/2fa/disable', {
            method: 'POST',
            body: JSON.stringify({ password, token })
        });
    }

    async getApiKeys() {
        return this.request('/settings/api-keys');
    }

    async getActiveSessions() {
        return this.request('/settings/sessions');
    }

    async generateApiKey(data) {
        return this.request('/settings/api-keys', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async deleteApiKey(keyId) {
        return this.request(`/settings/api-keys/${keyId}`, {
            method: 'DELETE'
        });
    }

    async terminateSession(sessionId) {
        return this.request(`/settings/sessions/${sessionId}`, {
            method: 'DELETE'
        });
    }

    async deleteAccount(payload) {
        return this.request('/settings/delete-account', {
            method: 'POST',
            body: JSON.stringify(payload)
        });
    }

    async exportUserData() {
        return this.request('/settings/export');
    }

    // Portfolio Editor APIs
    async getPortfolioConfig() {
        try {
            const response = await this.request('/portfolio/config');
            if (response && typeof response === 'object') return response;
            return { success: false, data: null, message: 'Unexpected portfolio config response' };
        } catch (error) {
            console.warn('Portfolio config API unavailable');
            return { success: false, data: null, message: error.message };
        }
    }

    async savePortfolioConfig(data) {
        try {
            return await this.request('/portfolio/config', {
                method: 'POST',
                body: JSON.stringify(data)
            });
        } catch (error) {
            console.warn('Portfolio save unavailable');
            return { success: false, error: error.message };
        }
    }

    async getPortfolioVersions() {
        try {
            return await this.request('/portfolio/versions');
        } catch (error) {
            console.warn('Portfolio versions unavailable');
            return { success: false, message: 'Failed to fetch portfolio versions' };
        }
    }

    async getCustomTemplates() {
        try {
            const response = await this.request('/portfolio/templates/custom');
            const templates = Array.isArray(response?.data)
                ? response.data
                : (Array.isArray(response?.templates) ? response.templates : []);
            return { success: true, data: templates };
        } catch (error) {
            console.warn('Custom templates API unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    async saveCustomTemplate(data) {
        try {
            return await this.request('/portfolio/templates/custom', {
                method: 'POST',
                body: JSON.stringify(data)
            });
        } catch (error) {
            console.warn('Save custom template unavailable');
            return { success: false, message: error.message };
        }
    }

    async getTemplateData(templateId) {
        try {
            // Check custom templates first
            const custom = await this.getCustomTemplates();
            if (custom && custom.success) {
                const found = (custom.data || []).find(t =>
                    String(t.id) === String(templateId) || String(t._id) === String(templateId)
                );
                if (found) return { success: true, data: found.config || found };
            }
            // Fall back to built-in templates
            const all = await this.request('/portfolio/templates');
            if (all && all.success && Array.isArray(all.data)) {
                const found = all.data.find(t => String(t.id) === String(templateId));
                if (found) return { success: true, data: found.config || found };
            }
            return { success: false, message: 'Template not found' };
        } catch (error) {
            console.warn('Template load unavailable');
            return { success: false, message: error.message };
        }
    }

    async publishPortfolio() {
        try {
            return await this.request('/portfolio/publish', { method: 'POST' });
        } catch (error) {
            console.warn('Portfolio publish unavailable');
            return { success: false, message: error.message };
        }
    }

    async unpublishPortfolio() {
        try {
            return await this.request('/portfolio/unpublish', { method: 'POST' });
        } catch (error) {
            console.warn('Portfolio unpublish unavailable');
            return { success: false, message: error.message };
        }
    }

    async restorePortfolioVersion(versionId) {
        try {
            return await this.request(`/portfolio/versions/${versionId}/restore`, { method: 'POST' });
        } catch (error) {
            console.warn('Portfolio version restore unavailable');
            return { success: false, message: error.message };
        }
    }

    async generateAIContent({ sectionType, prompt }) {
        try {
            const response = await this.request('/ai/chat', {
                method: 'POST',
                body: JSON.stringify({
                    message: prompt || `Generate professional portfolio content for the "${sectionType}" section. Respond with a list of suggestions, one per line.`,
                    stream: false
                })
            });
            if (response && response.success && response.message) {
                const content = response.message.content || '';
                const lines = content
                    .split('\n')
                    .map(l => l.replace(/^\s*[-*•\d.)]+\s*/, '').trim())
                    .filter(l => l.length > 3)
                    .slice(0, 6);
                return { success: true, data: lines.length ? lines : [content.trim()] };
            }
            return { success: false, message: 'AI generation failed' };
        } catch (error) {
            console.warn('AI content generation unavailable');
            return { success: false, message: error.message };
        }
    }

    // Lightweight client-side accessibility audit of the portfolio config
    async checkAccessibility(config) {
        const issues = [];
        const suggestions = [];
        const sections = config?.sections || [];

        if (!sections.length) {
            issues.push('No sections defined in the portfolio.');
        }

        const textColor = config?.theme?.textColor || '';
        const bgColor = config?.theme?.backgroundColor || '';
        if (textColor && bgColor) {
            suggestions.push('Verify the text/background contrast meets WCAG AA standards (4.5:1 for body text).');
        }

        if (config?.seo?.title) {
            suggestions.push('SEO title is set. Great!');
        } else {
            issues.push('SEO title is empty. Add one for better search visibility.');
        }

        sections.forEach(section => {
            const title = section?.content?.title;
            const desc = section?.content?.description;
            if (section?.visible !== false) {
                if (!title) issues.push(`Section "${section.name || section.id}" has no visible heading.`);
                if (!desc) suggestions.push(`Section "${section.name || section.id}" could include a description.`);
            }
        });

        return {
            success: true,
            score: Math.max(0, Math.min(100, 100 - issues.length * 15)),
            issues,
            suggestions
        };
    }

    // Lightweight client-side optimizer for the portfolio config
    async optimizePortfolio(config) {
        const suggestions = [];

        if (config?.theme?.fontFamily) {
            suggestions.push('Consider using a standard web font stack for better load performance.');
        }

        const images = [];
        (config?.sections || []).forEach(section => {
            const data = section?.content?.data;
            if (Array.isArray(data)) {
                data.forEach(item => {
                    if (item?.imageUrl || item?.thumbnail) {
                        images.push(item.imageUrl || item.thumbnail);
                    }
                });
            }
        });
        if (images.length > 5) {
            suggestions.push('More than 5 images detected. Consider lazy loading them for faster page load.');
        }

        if (config?.settings?.animations) {
            suggestions.push('Animations are enabled. Consider disabling them on mobile for smoother scrolling.');
        }

        suggestions.push('Ensure all external links open in a new tab with rel="noopener noreferrer".');

        return {
            success: true,
            suggestions
        };
    }

    async getOwnerPublicProfile() {
        try {
            return await this.request('/public/profile');
        } catch (error) {
            console.warn('Owner public profile unavailable');
            return { success: false, message: 'Failed to fetch profile' };
        }
    }

    async getPublicCV(username) {
        try {
            return await this.request(`/public/cv/${encodeURIComponent(username)}`);
        } catch (error) {
            console.warn('Public CV unavailable');
            return { success: false, message: 'Failed to fetch CV' };
        }
    }

    // CV APIs
    async getCV() {
        try {
            return await this.request('/cv');
        } catch (error) {
            console.warn('CV API unavailable');
            return { success: false, message: 'Failed to fetch CV' };
        }
    }

    async saveCV(data) {
        try {
            return await this.request('/cv', {
                method: 'POST',
                body: JSON.stringify(data)
            });
        } catch (error) {
            console.warn('CV save unavailable');
            return { success: false, error: error.message };
        }
    }

    async createCVVersion(name) {
        try {
            return await this.request('/cv/versions', {
                method: 'POST',
                body: JSON.stringify({ name })
            });
        } catch (error) {
            console.warn('CV version creation unavailable');
            return { success: false, message: 'Failed to create version' };
        }
    }

    async getCVVersions() {
        try {
            return await this.request('/cv/versions');
        } catch (error) {
            console.warn('CV versions unavailable');
            return { success: false, message: 'Failed to fetch versions' };
        }
    }

    async restoreCVVersion(versionId) {
        try {
            return await this.request(`/cv/versions/${versionId}/restore`, { method: 'POST' });
        } catch (error) {
            console.warn('CV version restore unavailable');
            return { success: false, message: 'Failed to restore version' };
        }
    }

    async deleteCVVersion(versionId) {
        try {
            return await this.request(`/cv/versions/${versionId}`, { method: 'DELETE' });
        } catch (error) {
            console.warn('CV version delete unavailable');
            return { success: false, message: 'Failed to delete version' };
        }
    }

    // Phase 33 — CV lifecycle: publish for visitors, review, import a JSON
    // export back into the draft, and read the holder's own public document.
    async publishCV() {
        return this.request('/cv/publish', { method: 'POST' });
    }

    async unpublishCV() {
        return this.request('/cv/unpublish', { method: 'POST' });
    }

    async reviewCV() {
        return this.request('/cv/review', { method: 'POST' });
    }

    async importCV(cv) {
        return this.request('/cv/import', {
            method: 'POST',
            body: JSON.stringify({ cv })
        });
    }

    /** Own public CV document (works while unpublished for the holder). */
    async getOwnPublicCV(username) {
        return this.request(`/public/cv/${encodeURIComponent(username)}`);
    }


    async getBookmarks() {
        try {
            return await this.request('/learning/bookmarks');
        } catch (error) {
            console.warn('Bookmarks unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    // Learning Center APIs
    async getCommunities() {
        try {
            return await this.request('/learning/communities');
        } catch (error) {
            console.warn('Communities unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    async getLearningResources() {
        try {
            return await this.request('/learning/resources');
        } catch (error) {
            console.warn('Learning resources unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    // Collaboration Requests APIs (Use /collaboration-requests to match server routes)
    async getCollaborationStats() {
        try {
            return await this.request('/collaboration-requests/stats');
        } catch (error) {
            console.warn('Collaboration stats unavailable');
            return { success: false, message: 'Failed to fetch collaboration stats' };
        }
    }

    async getCollaborationRequests() {
        try {
            return await this.request('/collaboration-requests/requests');
        } catch (error) {
            console.warn('Collaboration requests unavailable');
            return { success: false, data: [], message: error.message };
        }
    }


    // Reviews APIs
    async getFeaturedReviews() {
        try {
            return await this.request('/reviews/featured');
        } catch (error) {
            console.warn('Featured reviews unavailable');
            return { success: false, reviews: [], message: error.message };
        }
    }

    async getReviewAnalytics() {
        try {
            return await this.request('/reviews/analytics');
        } catch (error) {
            console.warn('Review analytics unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    // Analytics APIs
    async getAnalyticsTopProjects() {
        return this.request('/analytics/top-projects');
    }

    async getAnalyticsOverview(timeRange = '7d', filters = {}) {
        try {
            const query = new URLSearchParams({ timeRange, ...filters });
            return await this.request(`/analytics/overview?${query}`);
        } catch (error) {
            console.warn('Analytics overview unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    async getTrafficAnalytics(timeRange = '7d', filters = {}) {
        try {
            const query = new URLSearchParams({ timeRange, ...filters });
            return await this.request(`/analytics/traffic?${query}`);
        } catch (error) {
            console.warn('Traffic analytics unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    async getBehaviorAnalytics(timeRange = '7d', filters = {}) {
        try {
            const query = new URLSearchParams({ timeRange, ...filters });
            return await this.request(`/analytics/behavior?${query}`);
        } catch (error) {
            console.warn('Behavior analytics unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    async getConversionAnalytics(timeRange = '7d', filters = {}) {
        try {
            const query = new URLSearchParams({ timeRange, ...filters });
            return await this.request(`/analytics/conversion?${query}`);
        } catch (error) {
            console.warn('Conversion analytics unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    async getTechnicalAnalytics(timeRange = '7d', filters = {}) {
        try {
            const query = new URLSearchParams({ timeRange, ...filters });
            return await this.request(`/analytics/technical?${query}`);
        } catch (error) {
            console.warn('Technical analytics unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    async getSocialMediaAnalytics(timeRange = '7d') {
        try {
            const query = new URLSearchParams({ timeRange });
            return await this.request(`/analytics/social?${query}`);
        } catch (error) {
            console.warn('Social media analytics unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    async getSEOAnalytics(timeRange = '7d') {
        try {
            const query = new URLSearchParams({ timeRange });
            return await this.request(`/analytics/seo?${query}`);
        } catch (error) {
            console.warn('SEO analytics unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    async getCompetitorAnalytics(timeRange = '7d') {
        try {
            const query = new URLSearchParams({ timeRange });
            return await this.request(`/analytics/competitor?${query}`);
        } catch (error) {
            console.warn('Competitor analytics unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    async getGoalsProgress() {
        try {
            return await this.request('/analytics/goals');
        } catch (error) {
            console.warn('Goals progress unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    /**
     * Phase 60 — download the owner analytics report as a real PDF.
     *
     * The endpoint answers with a binary PDF, so this method intentionally
     * does NOT go through request() (which JSON-parses every body and would
     * corrupt the file). It returns the raw Blob for the dashboard to save.
     * Previously this method did not exist, so the "Export as PDF" button
     * threw a TypeError every time it was clicked.
     */
    async generatePDFReport(params = {}) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 60000);
        try {
            const response = await fetch(`${this.baseURL}/analytics/reports/pdf`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify({
                    timeRange: params.timeRange || '7d',
                    filters: params.filters || {},
                    sections: params.sections || []
                }),
                signal: controller.signal
            });
            if (!response.ok) {
                let message = `Request failed with status ${response.status}`;
                try {
                    const body = await response.json();
                    if (body && body.message) message = body.message;
                } catch (e) { /* non-JSON error body */ }
                throw new Error(message);
            }
            return await response.blob();
        } catch (error) {
            if (error.name === 'AbortError' || error.name === 'TimeoutError') {
                throw new Error('PDF generation timed out. Please try again.');
            }
            throw error;
        } finally {
            clearTimeout(timer);
        }
    }

    async getCustomEvents(timeRange = '7d', filters = {}) {
        try {
            const query = new URLSearchParams({ timeRange, ...filters });
            return await this.request(`/analytics/events?${query}`);
        } catch (error) {
            console.warn('Custom events unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    async getHeatmapData(page) {
        try {
            const query = new URLSearchParams({ page });
            return await this.request(`/analytics/heatmap?${query}`);
        } catch (error) {
            console.warn('Heatmap data unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    async getABTestResults() {
        try {
            return await this.request('/analytics/ab-tests');
        } catch (error) {
            console.warn('A/B test results unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    // ========== TESTIMONIALS ==========

    async getTestimonials(params = {}) {
        try {
            const query = new URLSearchParams(params);
            return await this.request(`/testimonials/public/testimonials?${query}`);
        } catch (error) {
            console.error('Error fetching testimonials:', error);
            return { success: false, message: error.message };
        }
    }

    // Owner-only list for the dashboard. The public endpoint returns only
    // visible entries, which made pending testimonials impossible to moderate
    // even though the owner stats endpoint counted them.
    async getAllTestimonials(params = {}) {
        try {
            const query = new URLSearchParams(params);
            const qs = query.toString();
            return await this.request(`/testimonials${qs ? `?${qs}` : ''}`);
        } catch (error) {
            console.error('Error fetching all testimonials:', error);
            return { success: false, testimonials: [], message: error.message };
        }
    }

    // Invite recipients are anonymous until they accept, so these endpoints
    // are deliberately public (rate limited server-side).
    async validateInviteToken(token) {
        return this.request(`/collaborators/invite/validate/${encodeURIComponent(token)}`);
    }

    async acceptInvite(token, payload) {
        return this.request(`/collaborators/invite/accept/${encodeURIComponent(token)}`, {
            method: 'POST',
            body: JSON.stringify(payload)
        });
    }

    async createTestimonial(testimonialData) {
        try {
            return await this.request('/testimonials', {
                method: 'POST',
                body: JSON.stringify(testimonialData)
            });
        } catch (error) {
            console.error('Error creating testimonial:', error);
            return { success: false, message: error.message };
        }
    }

    async updateTestimonial(id, testimonialData) {
        try {
            return await this.request(`/testimonials/${id}`, {
                method: 'PUT',
                body: JSON.stringify(testimonialData)
            });
        } catch (error) {
            console.error('Error updating testimonial:', error);
            return { success: false, message: error.message };
        }
    }

    async deleteTestimonial(id) {
        try {
            return await this.request(`/testimonials/${id}`, {
                method: 'DELETE'
            });
        } catch (error) {
            console.error('Error deleting testimonial:', error);
            return { success: false, message: error.message };
        }
    }

    async toggleTestimonialVisibility(id) {
        try {
            return await this.request(`/testimonials/${id}/toggle-visibility`, {
                method: 'PATCH'
            });
        } catch (error) {
            console.error('Error toggling testimonial visibility:', error);
            return { success: false, message: error.message };
        }
    }

    async toggleTestimonialFeatured(id) {
        try {
            return await this.request(`/testimonials/${id}/toggle-featured`, {
                method: 'PATCH'
            });
        } catch (error) {
            console.error('Error toggling testimonial featured:', error);
            return { success: false, message: error.message };
        }
    }

    async reorderTestimonials(testimonials) {
        try {
            return await this.request('/testimonials/reorder', {
                method: 'PUT',
                body: JSON.stringify({ testimonials })
            });
        } catch (error) {
            console.error('Error reordering testimonials:', error);
            return { success: false, message: error.message };
        }
    }

    async getTestimonialStats() {
        try {
            return await this.request('/testimonials/stats');
        } catch (error) {
            console.error('Error fetching testimonial stats:', error);
            return { success: false, message: error.message };
        }
    }

    async getTestimonialPublicStats() {
        try {
            return await this.request('/testimonials/public/testimonials/stats');
        } catch (error) {
            console.error('Error fetching public testimonial stats:', error);
            return { success: false, message: error.message };
        }
    }

    async submitTestimonial(testimonialData) {
        try {
            return await this.request('/testimonials/public/testimonials/submit', {
                method: 'POST',
                body: JSON.stringify(testimonialData)
            });
        } catch (error) {
            console.error('Error submitting testimonial:', error);
            return { success: false, message: error.message };
        }
    }

    async exportTestimonialsJSON() {
        try {
            return await this.request('/testimonials/export/json');
        } catch (error) {
            console.error('Error exporting testimonials:', error);
            return { success: false, message: error.message };
        }
    }

    async exportTestimonialsCSV() {
        try {
            const response = await fetch(`${this.baseURL}/testimonials/export/csv`, {
                headers: this.getHeaders()
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Export failed');
            }
            
            return response.blob();
        } catch (error) {
            console.error('Error exporting testimonials as CSV:', error);
            throw error;
        }
    }

    async bulkDeleteTestimonials(ids) {
        try {
            return await this.request('/testimonials/bulk-delete', {
                method: 'POST',
                body: JSON.stringify({ ids })
            });
        } catch (error) {
            console.error('Error bulk deleting testimonials:', error);
            return { success: false, message: error.message };
        }
    }

    async bulkUpdateTestimonials(ids, updates) {
        try {
            return await this.request('/testimonials/bulk-update', {
                method: 'POST',
                body: JSON.stringify({ ids, updates })
            });
        } catch (error) {
            console.error('Error bulk updating testimonials:', error);
            return { success: false, message: error.message };
        }
    }

    async toggleTestimonialVerified(id) {
        try {
            return await this.request(`/testimonials/${id}/toggle-verified`, {
                method: 'PATCH'
            });
        } catch (error) {
            console.error('Error toggling testimonial verified:', error);
            return { success: false, message: error.message };
        }
    }

    async getUserRetention(timeRange = '7d') {
        try {
            const query = new URLSearchParams({ timeRange });
            return await this.request(`/analytics/retention?${query}`);
        } catch (error) {
            console.warn('User retention data unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    async getConversionFunnel(timeRange = '7d') {
        try {
            const query = new URLSearchParams({ timeRange });
            return await this.request(`/analytics/funnel?${query}`);
        } catch (error) {
            console.warn('Conversion funnel unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    // Project Analytics API
    async getProjectAnalytics(projectId, timeframe = '30d') {
        try {
            const query = new URLSearchParams({ timeframe });
            return await this.request(`/projects/${projectId}/stats?${query}`);
        } catch (error) {
            console.warn('getProjectAnalytics unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    // Image handling methods
    async getProjectImage(projectId, imagePath) {
        try {
            // Try to construct image URL from relative path
            if (imagePath && typeof imagePath === 'string') {
                if (imagePath.startsWith('http')) {
                    return imagePath; // Already absolute URL
                } else if (imagePath.startsWith('/')) {
                    // Add base URL to absolute path
                    return `${this.baseURL}${imagePath}`;
                } else {
                    // Add base URL to relative path
                    return `${this.baseURL}/${imagePath}`;
                }
            }
            // Return placeholder if no image path
            return '/placeholder-project.jpg';
        } catch (error) {
            console.warn('Error processing project image path:', error);
            return '/placeholder-project.jpg';
        }
    }

    // Utility method to ensure image URLs are valid
    ensureValidImageUrl = (url, fallback = '/placeholder-image.jpg') => {
        if (!url) return fallback;
        
        // If it's already a full URL, return as is
        try {
            new URL(url);
            return url;
        } catch {
            // If it's a relative path, construct with base URL
            if (url.startsWith('/')) {
                return `${this.baseURL}${url}`;
            }
            return `${this.baseURL}/${url}`;
        }
    };

    // Media upload methods for projects
    async uploadProjectImage(projectId, imageData) {
        try {
            return await this.request(`/projects/${projectId}/images`, {
                method: 'POST',
                body: imageData,
                headers: {} // Don't set Content-Type so browser sets it with boundary
            });
        } catch (error) {
            console.error('Error uploading project image:', error);
            return { success: false, message: error.message };
        }
    }

    async getProjectMedia(projectId, filters = {}) {
        try {
            const query = new URLSearchParams(filters);
            return await this.request(`/projects/${projectId}/stats?${query}`);
        } catch (error) {
            console.warn('getProjectMedia unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    // Method to handle project images with fallback - enhanced to properly handle different image formats
    async getProjectWithImages(projectId) {
        try {
            const projectResponse = await this.getProject(projectId);
            
            if (projectResponse.success && projectResponse.data) {
                const project = projectResponse.data;
                
                // Process image URLs to ensure they're valid with multiple fallback options
                if (project.thumbnail) {
                    project.thumbnail = this.processImageUrl(project.thumbnail, '/placeholder-project.jpg');
                } else if (project.image) {
                    project.thumbnail = this.processImageUrl(project.image, '/placeholder-project.jpg');
                } else if (project.images && project.images.length > 0) {
                    project.thumbnail = this.processImageUrl(project.images[0], '/placeholder-project.jpg');
                } else {
                    project.thumbnail = '/placeholder-project.jpg';
                }
                
                // Process gallery images if they exist
                if (project.images && Array.isArray(project.images)) {
                    project.images = project.images.map(img => 
                        this.processImageUrl(img, '/placeholder-image.jpg')
                    );
                } else {
                    project.images = [project.thumbnail];
                }
                
                // Also handle other image fields that might exist
                if (project.coverImage) {
                    project.coverImage = this.processImageUrl(project.coverImage, '/placeholder-project.jpg');
                }
                if (project.gallery && Array.isArray(project.gallery)) {
                    project.gallery = project.gallery.map(img => 
                        this.processImageUrl(img, '/placeholder-image.jpg')
                    );
                }
                
                return { success: true, data: project };
            } else {
                // If the project data is not valid, return with placeholders
                return {
                    success: true,
                    data: {
                        ...projectResponse.data,
                        thumbnail: '/placeholder-project.jpg',
                        images: ['/placeholder-project.jpg'],
                        name: 'Project Name',
                        description: 'Project Description'
                    }
                };
            }
        } catch (error) {
            console.error('Error fetching project with images:', error);
            // Return project data with placeholder images
            return {
                success: true,
                data: {
                    thumbnail: '/placeholder-project.jpg',
                    images: ['/placeholder-project.jpg'],
                    name: 'Project Name',
                    description: 'Project data unavailable',
                    id: projectId
                }
            };
        }
    }
    
    // Helper method to process image URLs with various formats
    processImageUrl = (url, fallback = '/placeholder-image.jpg') => {
        if (!url) return fallback;
        
        // Handle various URL formats
        if (typeof url !== 'string') return fallback;
        
        // If it's already a complete URL
        if (url.startsWith('http://') || url.startsWith('https://')) {
            return url;
        }
        
        // If it's a data URL (base64 image)
        if (url.startsWith('data:image/')) {
            return url;
        }
        
        // If it's a relative path starting with /
        if (url.startsWith('/')) {
            // Avoid double slashes
            if (this.baseURL.endsWith('/') && url.startsWith('/')) {
                return this.baseURL.slice(0, -1) + url;
            }
            return this.baseURL + url;
        }
        
        // If it's a relative path (not starting with /)
        if (!url.startsWith('/')) {
            return this.baseURL + '/' + url;
        }
        
        return fallback;
    };

    async getAnalyticsAlerts() {
        try {
            return await this.request('/analytics/alerts');
        } catch (error) {
            console.warn('Analytics alerts unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    async exportAnalytics(params) {
        try {
            const query = new URLSearchParams(params);
            return await this.request(`/analytics/export?${query}`);
        } catch (error) {
            console.warn('Analytics export unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    // Additional Reviews and Visitors Analytics Endpoints

    // Reviews Analytics
    async getReviewsByRating(rating, params = {}) {
        try {
            const query = new URLSearchParams({ rating, ...params });
            return await this.request(`/reviews?${query}`);
        } catch (error) {
            console.warn('Reviews by rating unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    async getReviewsByDate(startDate, endDate, params = {}) {
        try {
            const query = new URLSearchParams({ startDate, endDate, ...params });
            return await this.request(`/reviews?${query}`);
        } catch (error) {
            console.warn('Reviews by date range unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    async getReviewsCount() {
        try {
            return await this.request('/reviews?count=true');
        } catch (error) {
            console.warn('Reviews count unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    async getAverageReviewRating() {
        try {
            return await this.request('/reviews?average=true');
        } catch (error) {
            console.warn('Average review rating unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    async getRecentReviews(limit = 5) {
        try {
            const query = new URLSearchParams({ limit });
            return await this.request(`/reviews?${query}`);
        } catch (error) {
            console.warn('Recent reviews unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    // Visitor Analytics
    async getVisitorDemographics() {
        try {
            return await this.request('/analytics/visitors/demographics');
        } catch (error) {
            console.warn('Visitor demographics unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    async getVisitorEngagement() {
        try {
            return await this.request('/analytics/visitors/engagement');
        } catch (error) {
            console.warn('Visitor engagement unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    async getVisitorFlow() {
        try {
            return await this.request('/analytics/visitors/flow');
        } catch (error) {
            console.warn('Visitor flow unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    async getVisitorSessions(timeRange = '7d') {
        try {
            const query = new URLSearchParams({ timeRange });
            return await this.request(`/analytics/visitors/sessions?${query}`);
        } catch (error) {
            console.warn('Visitor sessions unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    async getVisitorDevices() {
        try {
            return await this.request('/analytics/visitors/devices');
        } catch (error) {
            console.warn('Visitor devices unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    async getVisitorCountries() {
        try {
            return await this.request('/analytics/visitors/countries');
        } catch (error) {
            console.warn('Visitor countries unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    async getVisitorPages() {
        try {
            return await this.request('/analytics/visitors/pages');
        } catch (error) {
            console.warn('Visitor pages unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    async getVisitorSources() {
        try {
            return await this.request('/analytics/visitors/sources');
        } catch (error) {
            console.warn('Visitor sources unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    async getPeakVisitingHours() {
        try {
            return await this.request('/analytics/visitors/hours');
        } catch (error) {
            console.warn('Peak visiting hours unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    async getReturningVisitors() {
        try {
            return await this.request('/analytics/visitors/returning');
        } catch (error) {
            console.warn('Returning visitors unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    async getVisitorRetention() {
        try {
            return await this.request('/analytics/visitors/retention');
        } catch (error) {
            console.warn('Visitor retention unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    // Combined Reviews and Visitors Analytics
    async getCorrelationData() {
        try {
            return await this.request('/analytics/reviews-visitors/correlation');
        } catch (error) {
            console.warn('Reviews and visitors correlation unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    // Additional Learning Center Endpoints

    // Bookmark Management
    async addBookmark(bookmarkData) {
        try {
            return await this.request('/learning/bookmarks', {
                method: 'POST',
                body: JSON.stringify(bookmarkData)
            });
        } catch (error) {
            console.warn('Add bookmark unavailable');
            return { success: false, message: error.message };
        }
    }

    async removeBookmark(resourceId) {
        try {
            return await this.request(`/learning/bookmarks/${resourceId}`, {
                method: 'DELETE'
            });
        } catch (error) {
            console.warn('Remove bookmark unavailable');
            return { success: false, message: error.message };
        }
    }

    // Progress Management
    async updateProgress(progressData) {
        try {
            return await this.request('/learning/progress', {
                method: 'POST',
                body: JSON.stringify(progressData)
            });
        } catch (error) {
            console.warn('Update progress unavailable');
            return { success: false, message: error.message };
        }
    }

    // Comments System
    async addComment(commentData) {
        try {
            return await this.request('/learning/comments', {
                method: 'POST',
                body: JSON.stringify(commentData)
            });
        } catch (error) {
            console.warn('Add comment unavailable');
            return { success: false, message: error.message };
        }
    }

    async getComments(resourceId) {
        try {
            return await this.request(`/learning/comments/${resourceId}`);
        } catch (error) {
            console.warn('Get comments unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    // Rating System
    async rateResource(ratingData) {
        try {
            return await this.request('/learning/ratings', {
                method: 'POST',
                body: JSON.stringify(ratingData)
            });
        } catch (error) {
            console.warn('Rate resource unavailable');
            return { success: false, message: error.message };
        }
    }

    // Achievement System
    async getAchievements() {
        try {
            return await this.request('/learning/achievements');
        } catch (error) {
            console.warn('Get achievements unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    async getAchievementProgress() {
        try {
            return await this.request('/learning/achievements/progress');
        } catch (error) {
            console.warn('Get achievement progress unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    // Course/Tutorial Management
    async getCourse(courseId) {
        try {
            return await this.request(`/learning/courses/${courseId}`);
        } catch (error) {
            console.warn('Get course unavailable');
            return { success: false, message: error.message };
        }
    }

    async enrollInCourse(courseId) {
        try {
            return await this.request(`/learning/courses/${courseId}/enroll`, {
                method: 'POST'
            });
        } catch (error) {
            console.warn('Enroll in course unavailable');
            return { success: false, message: error.message };
        }
    }

    async getEnrolledCourses() {
        try {
            return await this.request('/learning/courses/enrolled');
        } catch (error) {
            console.warn('Get enrolled courses unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    // Quiz and Assessment
    async getQuizzes(courseId) {
        try {
            return await this.request(`/learning/quizzes?courseId=${courseId}`);
        } catch (error) {
            console.warn('Get quizzes unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    async submitQuiz(quizData) {
        try {
            return await this.request('/learning/quizzes/submit', {
                method: 'POST',
                body: JSON.stringify(quizData)
            });
        } catch (error) {
            console.warn('Submit quiz unavailable');
            return { success: false, message: error.message };
        }
    }

    // Certificates
    async getCertificates() {
        try {
            return await this.request('/learning/certificates');
        } catch (error) {
            console.warn('Get certificates unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    async getCertificate(certificateId) {
        try {
            return await this.request(`/learning/certificates/${certificateId}`);
        } catch (error) {
            console.warn('Get certificate unavailable');
            return { success: false, message: error.message };
        }
    }

    // Search and Discovery
    async searchLearningContent(query, filters = {}) {
        try {
            const params = new URLSearchParams({ query, ...filters });
            return await this.request(`/learning/search?${params}`);
        } catch (error) {
            console.warn('Search learning content unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    // Recommendations
    async getRecommendations() {
        try {
            return await this.request('/learning/recommendations');
        } catch (error) {
            console.warn('Get recommendations unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    // Learning Path
    async getLearningPaths() {
        try {
            return await this.request('/learning/paths');
        } catch (error) {
            console.warn('Get learning paths unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    async getLearningPath(pathId) {
        try {
            return await this.request(`/learning/paths/${pathId}`);
        } catch (error) {
            console.warn('Get learning path unavailable');
            return { success: false, message: error.message };
        }
    }

    // Notifications
    async getLearningNotifications() {
        try {
            return await this.request('/learning/notifications');
        } catch (error) {
            console.warn('Get learning notifications unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    async markLearningNotificationAsRead(notificationId) {
        try {
            return await this.request(`/learning/notifications/${notificationId}/read`, {
                method: 'POST'
            });
        } catch (error) {
            console.warn('Mark notification as read unavailable');
            return { success: false, message: error.message };
        }
    }

    // General Notification Management
    async getAllNotifications(params = {}) {
        try {
            const query = new URLSearchParams(params);
            return await this.request(`/notifications?${query}`);
        } catch (error) {
            console.warn('Get all notifications unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    async getUnreadNotifications() {
        try {
            return await this.request('/notifications/unread');
        } catch (error) {
            console.warn('Get unread notifications unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    async markNotificationAsRead(notificationId) {
        try {
            return await this.request(`/notifications/${notificationId}/read`, {
                method: 'POST'
            });
        } catch (error) {
            console.warn('Mark notification as read unavailable');
            return { success: false, message: error.message };
        }
    }

    async markAllNotificationsAsRead() {
        try {
            return await this.request('/notifications/mark-all-read', {
                method: 'POST'
            });
        } catch (error) {
            console.warn('Mark all notifications as read unavailable');
            return { success: false, message: error.message };
        }
    }

    async deleteNotification(notificationId) {
        try {
            return await this.request(`/notifications/${notificationId}`, {
                method: 'DELETE'
            });
        } catch (error) {
            console.warn('Delete notification unavailable');
            return { success: false, message: error.message };
        }
    }

    async deleteAllNotifications() {
        try {
            return await this.request('/notifications', {
                method: 'DELETE'
            });
        } catch (error) {
            console.warn('Delete all notifications unavailable');
            return { success: false, message: error.message };
        }
    }

    async getNotificationPreferences() {
        try {
            return await this.request('/notifications/preferences');
        } catch (error) {
            console.warn('Get notification preferences unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    async updateNotificationPreferences(preferences) {
        try {
            return await this.request('/notifications/preferences', {
                method: 'PUT',
                body: JSON.stringify(preferences)
            });
        } catch (error) {
            console.warn('Update notification preferences unavailable');
            return { success: false, message: error.message };
        }
    }

    async subscribeToPushNotifications(subscriptionData) {
        try {
            return await this.request('/notifications/push/subscribe', {
                method: 'POST',
                body: JSON.stringify(subscriptionData)
            });
        } catch (error) {
            console.warn('Subscribe to push notifications unavailable');
            return { success: false, message: error.message };
        }
    }

    async unsubscribeFromPushNotifications() {
        try {
            return await this.request('/notifications/push/unsubscribe', {
                method: 'POST'
            });
        } catch (error) {
            console.warn('Unsubscribe from push notifications unavailable');
            return { success: false, message: error.message };
        }
    }

    async sendNotification(notificationData) {
        try {
            return await this.request('/notifications/send', {
                method: 'POST',
                body: JSON.stringify(notificationData)
            });
        } catch (error) {
            console.warn('Send notification unavailable');
            return { success: false, message: error.message };
        }
    }

    async getNotificationHistory(params = {}) {
        try {
            const query = new URLSearchParams(params);
            return await this.request(`/notifications/history?${query}`);
        } catch (error) {
            console.warn('Get notification history unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    async getNotificationStats() {
        try {
            return await this.request('/notifications/stats');
        } catch (error) {
            console.warn('Get notification stats unavailable');
            return { success: true, data: { total: 0, unread: 0, today: 0 } };
        }
    }

    // AI Tracking and Analytics Endpoints

    // AI Interaction Tracking
    async trackAIInteraction(interactionData) {
        try {
            return await this.request('/ai/tracking/interaction', {
                method: 'POST',
                body: JSON.stringify(interactionData)
            });
        } catch (error) {
            console.warn('Track AI interaction unavailable');
            return { success: false, message: error.message };
        }
    }

    async getAIInteractionHistory(userId, params = {}) {
        try {
            const query = new URLSearchParams({ userId, ...params });
            return await this.request(`/ai/tracking/history?${query}`);
        } catch (error) {
            console.warn('Get AI interaction history unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    async getAIUsageStats(userId) {
        try {
            return await this.request(`/ai/tracking/usage/${userId}`);
        } catch (error) {
            console.warn('Get AI usage stats unavailable');
            return { success: true, data: { totalInteractions: 0, avgResponseTime: 0, mostUsedFeatures: [] } };
        }
    }

    async getAIEngagementMetrics(params = {}) {
        try {
            const query = new URLSearchParams(params);
            return await this.request(`/ai/tracking/engagement?${query}`);
        } catch (error) {
            console.warn('Get AI engagement metrics unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    async getAIInsights(params = {}) {
        try {
            const query = new URLSearchParams(params);
            return await this.request(`/ai/tracking/insights?${query}`);
        } catch (error) {
            console.warn('Get AI insights unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    async getAIPerformanceMetrics(params = {}) {
        try {
            const query = new URLSearchParams(params);
            return await this.request(`/ai/tracking/performance?${query}`);
        } catch (error) {
            console.warn('Get AI performance metrics unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    async getAIRecommendations(userId) {
        try {
            return await this.request(`/ai/tracking/recommendations/${userId}`);
        } catch (error) {
            console.warn('Get AI recommendations unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    async logAIEvent(eventData) {
        try {
            return await this.request('/ai/tracking/event', {
                method: 'POST',
                body: JSON.stringify(eventData)
            });
        } catch (error) {
            console.warn('Log AI event unavailable');
            return { success: false, message: error.message };
        }
    }

    async getAIConversionTracking(params = {}) {
        try {
            const query = new URLSearchParams(params);
            return await this.request(`/ai/tracking/conversion?${query}`);
        } catch (error) {
            console.warn('Get AI conversion tracking unavailable');
            return { success: true, data: { conversionRate: 0, totalConversions: 0, attributedValue: 0 } };
        }
    }

    async getAIBehaviorAnalysis(params = {}) {
        try {
            const query = new URLSearchParams(params);
            return await this.request(`/ai/tracking/behavior?${query}`);
        } catch (error) {
            console.warn('Get AI behavior analysis unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    async getAILeadingIndicators(params = {}) {
        try {
            const query = new URLSearchParams(params);
            return await this.request(`/ai/tracking/leading-indicators?${query}`);
        } catch (error) {
            console.warn('Get AI leading indicators unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    async getAIFunnelAnalysis(params = {}) {
        try {
            const query = new URLSearchParams(params);
            return await this.request(`/ai/tracking/funnel?${query}`);
        } catch (error) {
            console.warn('Get AI funnel analysis unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    async getAICohortAnalysis(params = {}) {
        try {
            const query = new URLSearchParams(params);
            return await this.request(`/ai/tracking/cohort?${query}`);
        } catch (error) {
            console.warn('Get AI cohort analysis unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    async getAIPredictiveAnalytics(params = {}) {
        try {
            const query = new URLSearchParams(params);
            return await this.request(`/ai/tracking/predictive?${query}`);
        } catch (error) {
            console.warn('Get AI predictive analytics unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    async getAIAttributionData(params = {}) {
        try {
            const query = new URLSearchParams(params);
            return await this.request(`/ai/tracking/attribution?${query}`);
        } catch (error) {
            console.warn('Get AI attribution data unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    async getAISentimentAnalysis(params = {}) {
        try {
            const query = new URLSearchParams(params);
            return await this.request(`/ai/tracking/sentiment?${query}`);
        } catch (error) {
            console.warn('Get AI sentiment analysis unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    async getAIHeatmapData(params = {}) {
        try {
            const query = new URLSearchParams(params);
            return await this.request(`/ai/tracking/heatmap?${query}`);
        } catch (error) {
            console.warn('Get AI heatmap data unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    async getAIUserSegmentation(params = {}) {
        try {
            const query = new URLSearchParams(params);
            return await this.request(`/ai/tracking/segmentation?${query}`);
        } catch (error) {
            console.warn('Get AI user segmentation unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    async getAIVisualizationData(params = {}) {
        try {
            const query = new URLSearchParams(params);
            return await this.request(`/ai/tracking/visualization?${query}`);
        } catch (error) {
            console.warn('Get AI visualization data unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    async getAIAnomalyDetection(params = {}) {
        try {
            const query = new URLSearchParams(params);
            return await this.request(`/ai/tracking/anomaly-detection?${query}`);
        } catch (error) {
            console.warn('Get AI anomaly detection unavailable');
            return { success: false, data: [], message: error.message };
        }
    }

    async getAIAudienceInsights(params = {}) {
        try {
            const query = new URLSearchParams(params);
            return await this.request(`/ai/tracking/audience-insights?${query}`);
        } catch (error) {
            console.warn('Get AI audience insights unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    async getAIContentEffectiveness(params = {}) {
        try {
            const query = new URLSearchParams(params);
            return await this.request(`/ai/tracking/content-effectiveness?${query}`);
        } catch (error) {
            console.warn('Get AI content effectiveness unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    async getAIFeedbackAnalysis(params = {}) {
        try {
            const query = new URLSearchParams(params);
            return await this.request(`/ai/tracking/feedback-analysis?${query}`);
        } catch (error) {
            console.warn('Get AI feedback analysis unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    async getAIExperimentTracking(params = {}) {
        try {
            const query = new URLSearchParams(params);
            return await this.request(`/ai/tracking/experiment?${query}`);
        } catch (error) {
            console.warn('Get AI experiment tracking unavailable');
            return { success: false, data: {}, message: error.message };
        }
    }

    // Seed Data Management
    async seedSkills(seedData) {
        try {
            return await this.request('/admin/seed/skills', {
                method: 'POST',
                body: JSON.stringify(seedData)
            });
        } catch (error) {
            console.warn('Seeding skills unavailable');
            return { success: false, message: error.message };
        }
    }

    async seedProjects(seedData) {
        try {
            return await this.request('/admin/seed/projects', {
                method: 'POST',
                body: JSON.stringify(seedData)
            });
        } catch (error) {
            console.warn('Seeding projects unavailable');
            return { success: false, message: error.message };
        }
    }

    async seedTestData() {
        try {
            return await this.request('/admin/seed/test-data', {
                method: 'POST'
            });
        } catch (error) {
            console.warn('Seeding test data unavailable');
            return { success: false, message: error.message };
        }
    }

    async resetDatabase() {
        try {
            return await this.request('/admin/reset', {
                method: 'POST'
            });
        } catch (error) {
            console.warn('Resetting database unavailable');
            return { success: false, message: error.message };
        }
    }

    // AI Service Methods
    async getUsageStats(userId) {
        try {
            return await this.request(`/ai/usage-stats${userId ? `?userId=${userId}` : ''}`);
        } catch (error) {
            console.warn('Usage stats unavailable:', error);
            return { usage: {} };
        }
    }

    async getAIPreferences(userId) {
        try {
            return await this.request(`/ai/preferences${userId ? `?userId=${userId}` : ''}`);
        } catch (error) {
            console.warn('AI preferences unavailable:', error);
            return { aiModel: 'gpt-3.5-turbo', aiProvider: 'openai', temperature: 0.7, maxTokens: 2000 };
        }
    }

    async updateAIPreferences(preferences) {
        try {
            return await this.request('/ai/preferences', {
                method: 'PUT',
                body: JSON.stringify(preferences)
            });
        } catch (error) {
            console.warn('Failed to update AI preferences:', error);
            return { success: false, message: error.message };
        }
    }

    async getTemplates(type) {
        try {
            const params = type ? `?type=${type}` : '';
            return await this.request(`/templates${params}`);
        } catch (error) {
            console.warn('Failed to fetch templates:', error);
            return { success: false, data: [] };
        }
    }

    async getTemplate(type, slug) {
        try {
            return await this.request(`/templates/${type}/${slug}`);
        } catch (error) {
            console.warn('Failed to fetch template:', error);
            return { success: false, data: null };
        }
    }

    // ---- User Workspaces: real CV / portfolio / account APIs ----

    /** Owner-only list of registered non-owner accounts (`/api/admin/users`). */
    async getAdminUsers(params = {}) {
        return this.request('/admin/users', { params });
    }

    /** Public portfolio of another user (`/api/public/portfolio/:username`). */
    async getPublicPortfolio(username) {
        return this.request(`/public/portfolio/${encodeURIComponent(username)}`);
    }

    /** CV export (`/api/cv/export/:format`). JSON returns the raw CV document. */
    async exportCV(format = 'json') {
        return this.request(`/cv/export/${encodeURIComponent(format)}`);
    }

    /** Built-in portfolio templates (`/api/portfolio/templates`). */
    async getPortfolioTemplates() {
        try {
            return await this.request('/portfolio/templates');
        } catch (error) {
            return { success: false, data: [], message: error.message };
        }
    }

    /** Apply a built-in template (`POST /api/portfolio/templates`). */
    async applyPortfolioTemplate(templateId) {
        return this.request('/portfolio/templates', {
            method: 'POST',
            body: JSON.stringify({ templateId })
        });
    }

    /** Owner-only: notify another account in real time. */
    async notifyUser(userId, payload) {
        return this.request(`/notifications/user/${encodeURIComponent(userId)}`, {
            method: 'POST',
            body: JSON.stringify(payload)
        });
    }

    // ---- Security Audit / Resources dashboard (owner-only, local data) ----

    /** Run/reuse the offline static security audit (`?refresh=1` forces a run). */
    async getSecurityAudit(params = {}) {
        return this.request('/admin/security-audit', { params });
    }

    /** Real, non-secret control and environment-presence facts. */
    async getSecurityControls() {
        return this.request('/admin/security-controls');
    }

    /** Local resource inventory: file metadata only, never contents. */
    async getResources() {
        return this.request('/admin/resources');
    }
}

export default new ApiService();
