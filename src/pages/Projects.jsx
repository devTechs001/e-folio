import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import apiService from '../services/api.service';
import cacheService, { CACHE_TTL } from '../services/cache.service';
import socketService from '../services/socket.service';
import { subscribeProjectsChanged } from '../utils/projectSync';
import { useSocket } from '../contexts/SocketContext';
import ProjectCard from './ProjectCard';
import ProjectModal from './ProjectModal';
import ProjectShare from './ProjectShare';
import ImageLightbox from './ImageLightbox';
import ProjectFilters from './ProjectFilters';
import NexStoreCard from '../components/NexStoreCard';
import ProjectShowcase from '../components/ProjectShowcase';
import ProjectsExperience from '../components/ProjectsExperience';
import ArchiveNote from '../components/ArchiveNote';
import SectionHeading from '../components/SectionHeading';
import { loadPublicSection, isLiveContent, getSnapshotSection, PUBLIC_ENDPOINTS } from '../services/publicContent';
import { dedupeProjects, isLabExperiment } from '../utils/labClassification';
import { recordDevIssue, publicEmptyCopy } from '../utils/publicMessaging';
import '../styles/Projects.css';

const Projects = () => {
    const { socket, connected } = useSocket();
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [contentSource, setContentSource] = useState('');
    const [filter, setFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [sortBy, setSortBy] = useState('featured'); // featured, newest, popular, views
    const [selectedProject, setSelectedProject] = useState(null);
    const [lightboxImage, setLightboxImage] = useState(null);
    const [viewMode, setViewMode] = useState('grid'); // grid, list, masonry
    const [favorites, setFavorites] = useState([]);
    const [selectedTechs, setSelectedTechs] = useState([]);
    const [showFilters, setShowFilters] = useState(false);
    const [projectsCollapsed, setProjectsCollapsed] = useState(false);
    const [techShowcaseCollapsed, setTechShowcaseCollapsed] = useState(true);
    const [scrollProgress, setScrollProgress] = useState(0);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);
    const [selectedTags, setSelectedTags] = useState([]);
    const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
    const [copiedView, setCopiedView] = useState(false);
    const techScrollerRef = useRef(null);
    const projectsGridRef = useRef(null);
    const loadedOnceRef = useRef(false);
    const searchInputRef = useRef(null);

    // Page-level scroll affordances only — the project cards are untouched.
    useEffect(() => {
        const onScroll = () => {
            const doc = document.documentElement;
            const max = doc.scrollHeight - doc.clientHeight;
            setScrollProgress(max > 0 ? Math.min(1, doc.scrollTop / max) : 0);
        };
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    useEffect(() => {
        if (typeof IntersectionObserver === 'undefined') {
            document.querySelectorAll('[data-reveal]').forEach(node => node.classList.add('is-visible'));
            return undefined;
        }
        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.08 });
        document.querySelectorAll('[data-reveal]').forEach(node => observer.observe(node));
        // A hidden tab / throttled preview iframe can delay the observer
        // callback indefinitely. Never leave a section (especially the top
        // headings) invisible because of an animation gate.
        const revealFallback = window.setTimeout(() => {
            document.querySelectorAll('[data-reveal]:not(.is-visible)')
                .forEach(node => node.classList.add('is-visible'));
        }, 1200);
        return () => {
            window.clearTimeout(revealFallback);
            observer.disconnect();
        };
    }, []);

    const updateTechScrollState = useCallback(() => {
        const strip = techScrollerRef.current;
        if (!strip) return;
        setCanScrollLeft(strip.scrollLeft > 4);
        setCanScrollRight(strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 4);
    }, []);

    useEffect(() => {
        updateTechScrollState();
        window.addEventListener('resize', updateTechScrollState);
        return () => window.removeEventListener('resize', updateTechScrollState);
        // `projects.length` is already initialised above. Referencing
        // `allTechnologies` here (it is a useMemo declared further down) put
        // the identifier in the temporal dead zone and crashed the whole page
        // during render. A stable count keeps the scroller state fresh without
        // re-running on every 30s poll that returns the same project list.
    }, [updateTechScrollState, projects.length]);

    const scrollTechStrip = useCallback(direction => {
        const strip = techScrollerRef.current;
        if (!strip) return;
        strip.scrollBy({ left: direction * Math.max(240, strip.clientWidth * 0.8), behavior: 'smooth' });
    }, []);

    const toggleTech = useCallback(tech => {
        setSelectedTechs(prev => prev.includes(tech) ? prev.filter(t => t !== tech) : [...prev, tech]);
    }, []);

    const toggleTag = useCallback(tag => {
        setSelectedTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);
    }, []);

    // `force` is used by polling, cross-tab refresh and dashboard broadcasts:
    // it bypasses the 10-minute cache so a count changed on the server is
    // visible on the public page without a manual reload.
    const loadProjects = useCallback(async (force = false) => {
        try {
            if (force) cacheService.delete('public_projects');
            const cached = force ? null : cacheService.get('public_projects');
            if (cached) {
                setProjects(cached);
                setContentSource('live');
                setLoading(false);
                return;
            }

            // Phase 49 — paint the saved copy first.
            //
            // The request below can take a second or more, and the page used to
            // show nothing until it settled, which is what read as "lagging".
            // The bundled catalogue is already in memory, so it is rendered
            // immediately and then reconciled with the live response. It is
            // labelled as the saved copy, never as live data.
            if (!loadedOnceRef.current) {
                const early = getSnapshotSection('projects').projects;
                const earlyItems = (Array.isArray(early) ? early : []).filter(p => !isLabExperiment(p));
                if (earlyItems.length) {
                    setProjects(dedupeProjects(earlyItems));
                    setContentSource('snapshot');
                    setLoading(false);
                }
            }

            if (!loadedOnceRef.current) setLoading(true);
            // Live API first; the saved local copy keeps the section complete
            // and consistent when the backend cannot supply it. No technical
            // detail is ever exposed to visitors.
            const response = await loadPublicSection('projects');
            // Phase 42: the Lab is a separate module with its own collection, so
            // this grid no longer has to filter lab records out — a lab entry
            // cannot appear in the projects endpoint at all. The only remaining
            // concern is a rebuild duplicating a record already present.
            //
            // Any legacy lab record still sitting in the Project collection is
            // still excluded here, so an un-migrated database cannot leak an
            // experiment into the portfolio grid.
            const isPortfolio = project => !isLabExperiment(project);
            const liveItems = (Array.isArray(response.projects) ? response.projects : []).filter(isPortfolio);
            // A live API may only publish a few records. Complete the section
            // from the same local saved copy used for offline visits, so the
            // public catalogue is never reduced to a partial live subset.
            const saved = getSnapshotSection('projects');
            const savedItems = (Array.isArray(saved.projects) ? saved.projects : []).filter(isPortfolio);
            // Shared identity rule: id first, then title slug.
            const items = dedupeProjects([...liveItems, ...savedItems]);
            const additions = items.length - liveItems.length;
            setProjects(items);
            // Saved records are labelled as the archive, never as live data.
            setContentSource(additions.length ? 'snapshot' : (response.source || ''));
            // Only cache genuine live-only data, so a saved copy never masks a
            // backend that comes back online.
            if (isLiveContent(response) && additions.length === 0) {
                cacheService.set('public_projects', items, CACHE_TTL.TEN_MINUTES);
            }
        } catch (error) {
            recordDevIssue({ section: 'projects', endpoint: PUBLIC_ENDPOINTS.projects, error });
            setProjects([]);
            setContentSource('');
        } finally {
            loadedOnceRef.current = true;
            setLoading(false);
        }
    }, [setProjects, setLoading]);

    // Single normalizer for every server broadcast (public namespace, root
    // namespace and legacy names). Matching by id OR title means an archive
    // copy with a slug id still picks up a dashboard edit to the real record.
    const applyProjectStats = useCallback(data => {
        if (!data || typeof data !== 'object') return;
        const project = data.project && typeof data.project === 'object' ? data.project : null;
        const id = data.projectId ?? project?.id ?? project?._id ?? data.id;
        const idText = id === undefined || id === null ? '' : String(id);
        const title = String(data.title ?? project?.title ?? data.name ?? '').trim().toLowerCase();
        const likes = Number(data.likes ?? project?.likes);
        const views = Number(data.views ?? project?.views);
        const action = String(data.action || 'stats');

        if (action === 'created' && project) {
            setProjects(prev => prev.some(p => String(p.title || '').trim().toLowerCase() === title)
                ? prev : [project, ...prev]);
            return;
        }
        if (action === 'deleted' && idText) {
            setProjects(prev => prev.filter(p => String(p.id ?? p._id ?? '') !== idText));
            return;
        }
        if (!idText && !title) return;

        setProjects(prev => prev.map(p => {
            const matches = (idText && String(p.id ?? p._id ?? '') === idText)
                || (title && String(p.title || '').trim().toLowerCase() === title);
            if (!matches) return p;
            const next = { ...p };
            if (Number.isFinite(likes)) next.likes = likes;
            if (Number.isFinite(views)) next.views = views;
            if (project) Object.assign(next, project, { id: p.id ?? project.id ?? project._id });
            return next;
        }));
    }, [setProjects]);

    const loadFavorites = () => {
        const saved = localStorage.getItem('favoriteProjects');
        if (saved) {
            setFavorites(JSON.parse(saved));
        }
    };

    const toggleFavorite = useCallback(async (projectId) => {
        try {
            // Try to toggle via API first
            await apiService.toggleFavoriteProject(projectId);
            
            // Update local state regardless of API success
            setFavorites(prev => {
                const newFavorites = prev.includes(projectId)
                    ? prev.filter(id => id !== projectId)
                    : [...prev, projectId];
                localStorage.setItem('favoriteProjects', JSON.stringify(newFavorites));
                return newFavorites;
            });
            
            // Show success feedback (could use a toast notification here)
            console.log(`Project ${projectId} ${favorites.includes(projectId) ? 'removed from' : 'added to'} favorites`);
        } catch (error) {
            console.error('Error toggling favorite:', error);
            // Fallback to local state only
            setFavorites(prev => {
                const newFavorites = prev.includes(projectId)
                    ? prev.filter(id => id !== projectId)
                    : [...prev, projectId];
                localStorage.setItem('favoriteProjects', JSON.stringify(newFavorites));
                return newFavorites;
            });
        }
    }, [favorites]);

    const incrementViews = useCallback(async (projectId) => {
        try {
            const response = await apiService.request(`/public/projects/${projectId}/view`, {
                method: 'POST'
            });
            // Trust the persisted server value, not a local guess. The server
            // also broadcasts it to every other open public page.
            const views = Number(response?.views);
            setProjects(prev => prev.map(p =>
                String(p.id ?? p._id ?? '') === String(projectId) && Number.isFinite(views)
                    ? { ...p, views }
                    : p
            ));
        } catch (error) {
            // Archive-only copies are not server records; keep diagnostics
            // developer-side and never invent a count for public visitors.
            recordDevIssue({ section: 'projects', endpoint: PUBLIC_ENDPOINTS.projects, error });
        }
    }, [setProjects]);

    const incrementLikes = useCallback(async (projectId) => {
        try {
            // Both counters now use the same public API prefix. The server
            // toggles like state per visitor and returns the persisted count.
            const response = await apiService.request(`/public/projects/${projectId}/like`, {
                method: 'POST'
            });
            const likes = Number(response?.likes);
            setProjects(prev => prev.map(p =>
                String(p.id ?? p._id ?? '') === String(projectId) && Number.isFinite(likes)
                    ? { ...p, likes }
                    : p
            ));
        } catch (error) {
            recordDevIssue({ section: 'projects', endpoint: PUBLIC_ENDPOINTS.projects, error });
        }
    }, [setProjects]);

    const shareProject = useCallback(async (projectId, platform = 'native') => {
        try {
            const project = projects.find(p => p.id === projectId);
            if (!project) return;

            const shareData = {
                title: project.title,
                text: project.description,
                url: `${window.location.origin}/projects/${projectId}`
            };

            if (platform === 'native' && navigator.share) {
                // Use native share API
                await navigator.share(shareData);
            } else {
                // Fallback to API and manual sharing
                await apiService.shareProject(projectId, platform);
                
                // Create share URL based on platform
                let shareUrl = shareData.url;
                switch (platform) {
                    case 'twitter':
                        shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareData.text)}&url=${encodeURIComponent(shareData.url)}`;
                        break;
                    case 'linkedin':
                        shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareData.url)}`;
                        break;
                    case 'facebook':
                        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareData.url)}`;
                        break;
                    default:
                        // Copy to clipboard
                        await navigator.clipboard.writeText(shareData.url);
                        console.log('Project link copied to clipboard!');
                        return;
                }
                
                // Open share URL in new window
                window.open(shareUrl, '_blank', 'width=600,height=400');
            }

            // Update share count
            setProjects(prev => prev.map(p => 
                p.id === projectId ? { ...p, shares: (p.shares || 0) + 1 } : p
            ));
            
        } catch (error) {
            console.error('Error sharing project:', error);
            // Fallback to copying link
            const project = projects.find(p => p.id === projectId);
            if (project) {
                await navigator.clipboard.writeText(`${window.location.origin}/projects/${projectId}`);
                console.log('Project link copied to clipboard!');
            }
        }
    }, [projects]);


    useEffect(() => {
        loadProjects();
        loadFavorites();
    }, [loadProjects]);

    // Anonymous visitors have no authenticated root socket (SocketContext only
    // connects for signed-in users), so the read-only /public-projects
    // namespace is the primary real-time channel for public counts.
    useEffect(() => socketService.subscribePublicProjects(applyProjectStats), [applyProjectStats]);

    // Root-namespace events are still handled for signed-in sessions. These
    // are the names the server actually emits; the legacy `project:*` names are
    // kept so older events do not silently disappear.
    useEffect(() => {
        if (!connected || !socket) return undefined;
        const onEvent = data => applyProjectStats(data);
        const events = [
            'project_changed', 'project_updated', 'project_view', 'project_like',
            'project:updated', 'project:liked', 'project:viewed', 'project:created'
        ];
        events.forEach(event => socket.on(event, onEvent));
        return () => events.forEach(event => socket.off(event, onEvent));
    }, [connected, socket, applyProjectStats]);

    // Polling is the reliable fallback when sockets are unavailable, and
    // cross-tab signals make a dashboard save visible immediately. Hidden tabs
    // are skipped so background pages do not generate needless requests.
    useEffect(() => {
        const refresh = () => {
            if (typeof document === 'undefined' || !document.hidden) loadProjects(true);
        };
        const onVisible = () => { if (!document.hidden) refresh(); };
        const interval = setInterval(refresh, 30000);
        const unsubscribe = subscribeProjectsChanged(refresh);
        document.addEventListener('visibilitychange', onVisible);
        return () => {
            clearInterval(interval);
            document.removeEventListener('visibilitychange', onVisible);
            unsubscribe();
        };
    }, [loadProjects]);

    // Listen for settings changes from dashboard
    useEffect(() => {
        const handleSettingsChange = () => {
            console.log('[Projects] Settings changed, refreshing data...');
            cacheService.delete('public_projects');
            loadProjects(true);
        };
        window.addEventListener('settingsChanged', handleSettingsChange);
        return () => window.removeEventListener('settingsChanged', handleSettingsChange);
    }, [loadProjects]);

    // Phase 46 — the grid viewport is capped at five rows. `--project-card-est-height`
    // is the typical card height; raise it if the card copy runs long. Narrow
    // screens drop the cap in CSS, because one column is the whole grid there.
    const projectsViewportMax = 'calc(5 * (var(--project-card-est-height, 420px) + 2rem))';

    // Enhanced filtering and sorting logic
    const filteredAndSortedProjects = useMemo(() => {
        let result = [...projects];

        // Search filter
        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            result = result.filter(project =>
                project.title.toLowerCase().includes(query) ||
                project.description.toLowerCase().includes(query) ||
                project.technologies?.some(tech => tech.toLowerCase().includes(query)) ||
                project.tags?.some(tag => tag.toLowerCase().includes(query))
            );
        }

        // Category filter
        if (filter !== 'all') {
            result = result.filter(p => p.category === filter);
        }

        // Technology filter
        if (selectedTechs.length > 0) {
            result = result.filter(p =>
                selectedTechs.every(tech =>
                    p.technologies?.some(t => t.toLowerCase() === tech.toLowerCase())
                )
            );
        }

        // Tag filter (phase 23)
        if (selectedTags.length > 0) {
            result = result.filter(p =>
                selectedTags.every(tag => (p.tags || []).includes(tag))
            );
        }

        // Device-only favourites filter (phase 23)
        if (showFavoritesOnly) {
            result = result.filter(p => favorites.includes(p.id));
        }

        // Sorting
        //
        // Phase 46 — newest first by default. The grid is meant to lead with the
        // work the system most recently published, not with whatever order the
        // API or the saved snapshot happened to return. Every comparator falls
        // back to completion date and then to title, so two cards with equal
        // rank never swap places between renders.
        const byNewest = (a, b) =>
            new Date(b.completionDate || 0) - new Date(a.completionDate || 0);
        const byTitle = (a, b) => String(a.title || '').localeCompare(String(b.title || ''));
        const settle = (primary, a, b) => primary(a, b) || byNewest(a, b) || byTitle(a, b);

        result.sort((a, b) => {
            switch (sortBy) {
                case 'featured':
                    return settle(
                        (x, y) => (y.featured ? 1 : 0) - (x.featured ? 1 : 0),
                        a, b
                    );
                case 'newest':
                    return byNewest(a, b) || byTitle(a, b);
                case 'popular':
                    return settle((x, y) => (y.likes || 0) - (x.likes || 0), a, b);
                case 'views':
                    return settle((x, y) => (y.views || 0) - (x.views || 0), a, b);
                case 'alphabetical':
                    return byTitle(a, b);
                case 'oldest':
                    return -byNewest(a, b) || byTitle(a, b);
                case 'stack':
                    return settle(
                        (x, y) => (y.technologies || []).length - (x.technologies || []).length,
                        a, b
                    );
                default:
                    return 0;
            }
        });

        return result;
    }, [projects, filter, searchQuery, sortBy, selectedTechs, selectedTags, showFavoritesOnly, favorites]);

    const categories = useMemo(() => {
        const allCategories = projects.map(p => p.category).filter(Boolean);
        const uniqueCategories = [...new Set(allCategories)];
        return ['all', ...uniqueCategories];
    }, [projects]);

    const allTechnologies = useMemo(() => {
        const techs = projects.flatMap(p => p.technologies || []);
        return [...new Set(techs)].sort();
    }, [projects]);

    const allTags = useMemo(() => {
        const tags = projects.flatMap(p => p.tags || []);
        return [...new Set(tags)].sort();
    }, [projects]);

    const projectStats = useMemo(() => ({
        total: projects.length,
        featured: projects.filter(p => p.featured).length,
        totalViews: projects.reduce((sum, p) => sum + (p.views || 0), 0),
        totalLikes: projects.reduce((sum, p) => sum + (p.likes || 0), 0)
    }), [projects]);

    // A zero total is not meaningful public information, so it is omitted
    // instead of being displayed as "0" or "0.0k".
    const summaryCards = useMemo(() => ([
        { label: 'Total Projects', count: projectStats.total, display: projectStats.total },
        { label: 'Featured', count: projectStats.featured, display: projectStats.featured },
        { label: 'Total Views', count: projectStats.totalViews, display: `${(projectStats.totalViews / 1000).toFixed(1)}k` },
        { label: 'Total Likes', count: projectStats.totalLikes, display: projectStats.totalLikes }
    ].filter(card => card.count > 0)), [projectStats]);

    // Phase 23: shareable filtered views, keyboard shortcuts and quick tools.
    // These hooks read only values declared above, so no dependency array is
    // evaluated in the temporal dead zone.
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const q = params.get('q');
        const category = params.get('category');
        const sort = params.get('sort');
        const view = params.get('view');
        if (q) setSearchQuery(q);
        if (category && categories.includes(category)) setFilter(category);
        if (params.getAll('tech').length) setSelectedTechs(params.getAll('tech').filter(t => allTechnologies.includes(t)));
        if (params.getAll('tag').length) setSelectedTags(params.getAll('tag').filter(t => allTags.includes(t)));
        if (['featured', 'newest', 'popular', 'views', 'alphabetical', 'oldest', 'stack'].includes(sort)) setSortBy(sort);
        if (['grid', 'list', 'masonry'].includes(view)) setViewMode(view);
        if (params.get('favorites') === '1') setShowFavoritesOnly(true);
    }, [categories, allTechnologies, allTags]);

    useEffect(() => {
        const onKeyDown = event => {
            const node = event.target;
            const typing = node?.tagName === 'INPUT' || node?.tagName === 'TEXTAREA' || node?.isContentEditable;
            if (event.key === '/' && !typing) {
                event.preventDefault();
                searchInputRef.current?.focus();
            }
            if (event.key === 'Escape') {
                setSelectedProject(null);
                setLightboxImage(null);
                if (document.activeElement === searchInputRef.current) setSearchQuery('');
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    const copyViewLink = useCallback(() => {
        const params = new URLSearchParams();
        if (searchQuery) params.set('q', searchQuery);
        if (filter !== 'all') params.set('category', filter);
        selectedTechs.forEach(tech => params.append('tech', tech));
        selectedTags.forEach(tag => params.append('tag', tag));
        if (sortBy !== 'featured') params.set('sort', sortBy);
        if (viewMode !== 'grid') params.set('view', viewMode);
        if (showFavoritesOnly) params.set('favorites', '1');
        const query = params.toString();
        const base = `${window.location.origin}${window.location.pathname}#projects`;
        const link = query ? `${base}?${query}` : base;
        if (!navigator.clipboard?.writeText) return;
        navigator.clipboard.writeText(link).then(() => {
            setCopiedView(true);
            window.setTimeout(() => setCopiedView(false), 2000);
        }).catch(() => setCopiedView(false));
    }, [searchQuery, filter, selectedTechs, selectedTags, sortBy, viewMode, showFavoritesOnly]);

    const surpriseMe = useCallback(() => {
        const pool = filteredAndSortedProjects.length ? filteredAndSortedProjects : projects;
        if (!pool.length) return;
        setSelectedProject(pool[Math.floor(Math.random() * pool.length)]);
    }, [filteredAndSortedProjects, projects]);

    const resetAllFilters = useCallback(() => {
        setSearchQuery('');
        setFilter('all');
        setSelectedTechs([]);
        setSelectedTags([]);
        setShowFavoritesOnly(false);
        setSortBy('featured');
        setViewMode('grid');
    }, []);

    const backToTop = useCallback(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, []);

    // Phase 49 — the page used to return a full-screen loader until the fetch
    // settled, so the whole page was blank and then snapped in. It now always
    // renders its shell and shows skeleton cards where the grid will be, which
    // removes the layout jump and the perceived "lag".
    if (loading && !projects.length) {
        return (
            <section className="projects-section bg-bgColor py-20 px-4 md:px-8 lg:px-16" id="projects">
                <div className="portfolio-hero max-w-7xl mx-auto mb-16">
                    <div className="text-center mb-12 projects-header">
                        <p className="text-textColor/60 text-sm uppercase tracking-[0.2em] mb-3">Portfolio</p>
                        <h2 className="text-3xl md:text-4xl font-bold text-textColor mb-3">
                            Loading <span className="gradient-text">Projects</span>
                        </h2>
                        <p className="text-textColor/60">Fetching the latest published work…</p>
                    </div>
                </div>
                <div className="max-w-7xl mx-auto" aria-busy="true" aria-live="polite">
                    <div className="projects-grid view-mode-grid">
                        {Array.from({ length: 6 }).map((_, index) => (
                            <div
                                key={`projects-skeleton-${index}`}
                                className="project-skeleton"
                                style={{ animationDelay: `${index * 0.08}s` }}
                                aria-hidden="true"
                            >
                                <div className="project-skeleton__media" />
                                <div className="project-skeleton__line project-skeleton__line--title" />
                                <div className="project-skeleton__line" />
                                <div className="project-skeleton__line project-skeleton__line--short" />
                            </div>
                        ))}
                    </div>
                    <span className="sr-only">Loading projects</span>
                </div>
            </section>
        );
    }

    return (
        <section className="projects-section bg-bgColor py-20 px-4 md:px-8 lg:px-16" id="projects">
            <div
                className="projects-scroll-progress"
                style={{ transform: `scaleX(${scrollProgress})` }}
                aria-hidden="true"
            />
            {/* Enhanced Header with Stats — phase 23 remodel.
                The top section is deliberately NOT gated by data-reveal:
                headings must render immediately, never wait on an observer. */}
            <div className="portfolio-hero max-w-7xl mx-auto mb-16">
                <div className="text-center mb-12 projects-header">
                    <SectionHeading
                        text="Latest Projects"
                        accent="Projects"
                        lede="Explore my portfolio of innovative solutions and creative implementations"
                    >
                        <ArchiveNote source={contentSource} />
                    </SectionHeading>

                    {/* Enhanced featured link: same destination, real copy/share/QR actions. */}
                    <div className="flex justify-center mb-8 w-full">
                        <NexStoreCard variant="banner" />
                    </div>

                    {/* Additional verified external project links (shared JSON + seeder). */}
                    <div className="flex justify-center mb-8 w-full">
                        <ProjectShowcase />
                    </div>

                    {/* Stats Cards — zero-valued totals are never shown. */}
                    {summaryCards.length > 0 && (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto mb-8">
                            {summaryCards.map(card => (
                                <div className="stat-card" key={card.label}>
                                    <div className="stat-number gradient-text">{card.display}</div>
                                    <div className="stat-label">{card.label}</div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Vast page-level feature layer: headings, metrics, spotlight,
                    category browser, technology/tag indexes, compare, timeline,
                    quick tools and keyboard shortcuts. Cards stay untouched. */}
                <ProjectsExperience
                    projects={projects}
                    filtered={filteredAndSortedProjects}
                    categories={categories}
                    filter={filter}
                    onCategoryChange={setFilter}
                    selectedTechs={selectedTechs}
                    onTechToggle={toggleTech}
                    selectedTags={selectedTags}
                    onTagToggle={toggleTag}
                    favorites={favorites}
                    showFavoritesOnly={showFavoritesOnly}
                    onToggleFavoritesOnly={() => setShowFavoritesOnly(prev => !prev)}
                    onOpenProject={setSelectedProject}
                    onCopyView={copyViewLink}
                    copiedView={copiedView}
                    onSurpriseMe={surpriseMe}
                    onResetFilters={resetAllFilters}
                    onBackToTop={backToTop}
                />

                {/* Search and Controls */}
                <div className="mb-8 projects-toolbar" data-reveal>
                    <div className="projects-controls flex flex-col md:flex-row gap-4 items-center justify-between mb-6">
                        {/* Search Bar */}
                        <div className="search-container w-full md:w-96">
                            <i className="fa-solid fa-search search-icon"></i>
                            <input
                                ref={searchInputRef}
                                type="text"
                                placeholder="Search projects, technologies, tags..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="search-input"
                            />
                            {searchQuery && (
                                <button
                                    onClick={() => setSearchQuery('')}
                                    className="search-clear"
                                >
                                    <i className="fa-solid fa-times"></i>
                                </button>
                            )}
                        </div>

                        {/* View Mode and Sort */}
                        <div className="flex gap-4 items-center">
                            {/* View Mode Toggles */}
                            <div className="view-mode-container">
                                <button
                                    onClick={() => setViewMode('grid')}
                                    className={`view-mode-btn ${viewMode === 'grid' ? 'active' : ''}`}
                                    title="Grid View"
                                >
                                    <i className="fa-solid fa-grip"></i>
                                </button>
                                <button
                                    onClick={() => setViewMode('list')}
                                    className={`view-mode-btn ${viewMode === 'list' ? 'active' : ''}`}
                                    title="List View"
                                >
                                    <i className="fa-solid fa-list"></i>
                                </button>
                                <button
                                    onClick={() => setViewMode('masonry')}
                                    className={`view-mode-btn ${viewMode === 'masonry' ? 'active' : ''}`}
                                    title="Masonry View"
                                >
                                    <i className="fa-solid fa-th"></i>
                                </button>
                            </div>

                            {/* Sort Dropdown */}
                            <select
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value)}
                                className="sort-select"
                            >
                                <option value="featured">Featured First</option>
                                <option value="newest">Newest First</option>
                                <option value="popular">Most Popular</option>
                                <option value="views">Most Viewed</option>
                                <option value="alphabetical">A-Z</option>
                                <option value="oldest">Oldest First</option>
                                <option value="stack">Largest Stack</option>
                            </select>

                            {/* Advanced Filters Toggle */}
                            <button
                                onClick={() => setShowFilters(!showFilters)}
                                className={`filter-toggle-btn ${showFilters ? 'active' : ''}`}
                            >
                                <i className="fa-solid fa-filter"></i>
                                <span className="hidden md:inline">Filters</span>
                                {(selectedTechs.length > 0 || filter !== 'all') && (
                                    <span className="filter-badge">{selectedTechs.length + (filter !== 'all' ? 1 : 0)}</span>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Advanced Filters Panel */}
                    {showFilters && (
                        <ProjectFilters
                            categories={categories}
                            technologies={allTechnologies}
                            tags={allTags}
                            selectedCategory={filter}
                            selectedTechs={selectedTechs}
                            onCategoryChange={setFilter}
                            onTechChange={setSelectedTechs}
                        />
                    )}

                    {/* Category Pills */}
                    {categories.length > 1 && (
                        <div className="flex flex-wrap gap-3 justify-center">
                            {categories.map((category) => (
                                <button
                                    key={category}
                                    onClick={() => setFilter(category)}
                                    className={`category-pill ${filter === category ? 'active' : ''}`}
                                >
                                    <span>{category.charAt(0).toUpperCase() + category.slice(1)}</span>
                                    <span className="category-count">
                                        {category === 'all' 
                                            ? projects.length 
                                            : projects.filter(p => p.category === category).length}
                                    </span>
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Visible filter buttons for every technology actually used
                        by the projects. Horizontal scroller keeps long lists tidy. */}
                    {allTechnologies.length > 0 && (
                        <div className="tech-scroller" data-reveal>
                            <div className="tech-scroller__head">
                                <span className="tech-scroller__label">
                                    <i className="fa-solid fa-layer-group"></i> Filter by technology
                                </span>
                                <button
                                    type="button"
                                    className="tech-scroller__jump"
                                    onClick={() => projectsGridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                                >
                                    <i className="fa-solid fa-arrow-down"></i> Jump to projects
                                </button>
                            </div>
                            <div className="tech-scroller__viewport">
                                <button
                                    type="button"
                                    className="tech-scroller__arrow"
                                    onClick={() => scrollTechStrip(-1)}
                                    disabled={!canScrollLeft}
                                    aria-label="Scroll technology filters left"
                                >
                                    <i className="fa-solid fa-chevron-left"></i>
                                </button>
                                <div
                                    className="tech-scroller__strip"
                                    ref={techScrollerRef}
                                    onScroll={updateTechScrollState}
                                >
                                    {allTechnologies.map(tech => {
                                        const count = projects.filter(p => (p.technologies || []).includes(tech)).length;
                                        return (
                                            <button
                                                key={tech}
                                                type="button"
                                                className={`tech-chip ${selectedTechs.includes(tech) ? 'active' : ''}`}
                                                onClick={() => toggleTech(tech)}
                                                aria-pressed={selectedTechs.includes(tech)}
                                            >
                                                <span>{tech}</span>
                                                <span className="tech-chip__count">{count}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                                <button
                                    type="button"
                                    className="tech-scroller__arrow"
                                    onClick={() => scrollTechStrip(1)}
                                    disabled={!canScrollRight}
                                    aria-label="Scroll technology filters right"
                                >
                                    <i className="fa-solid fa-chevron-right"></i>
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Active Filters Display */}
                {(searchQuery || selectedTechs.length > 0 || filter !== 'all') && (
                    <div className="active-filters">
                        <span className="text-textColor/70 text-sm">Active Filters:</span>
                        <div className="flex flex-wrap gap-2">
                            {searchQuery && (
                                <span className="filter-tag">
                                    Search: "{searchQuery}"
                                    <button onClick={() => setSearchQuery('')}>×</button>
                                </span>
                            )}
                            {filter !== 'all' && (
                                <span className="filter-tag">
                                    Category: {filter}
                                    <button onClick={() => setFilter('all')}>×</button>
                                </span>
                            )}
                            {selectedTechs.map(tech => (
                                <span key={tech} className="filter-tag">
                                    Tech: {tech}
                                    <button onClick={() => setSelectedTechs(prev => prev.filter(t => t !== tech))}>×</button>
                                </span>
                            ))}
                            {(searchQuery || selectedTechs.length > 0 || filter !== 'all') && (
                                <button
                                    onClick={() => {
                                        setSearchQuery('');
                                        setSelectedTechs([]);
                                        setFilter('all');
                                    }}
                                    className="clear-all-filters"
                                >
                                    Clear All
                                </button>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Projects Grid */}
            <div className="max-w-7xl mx-auto" ref={projectsGridRef}>
                {/* Section Toggle */}
                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-2xl font-bold text-textColor">
                        All Projects
                        <span className="text-mainColor text-lg ml-2">({filteredAndSortedProjects.length})</span>
                    </h3>
                    <button
                        onClick={() => setProjectsCollapsed(!projectsCollapsed)}
                        className="flex items-center gap-2 px-4 py-2 rounded-full bg-mainColor/10 border border-mainColor/30 text-textColor hover:bg-mainColor/20 transition-all duration-300"
                    >
                        <i className={`fa-solid fa-chevron-${projectsCollapsed ? 'down' : 'up'} transition-transform duration-300`}></i>
                        <span className="text-sm">{projectsCollapsed ? 'Show Projects' : 'Hide Projects'}</span>
                    </button>
                </div>

                {!projectsCollapsed && (
                    <>
                {filteredAndSortedProjects.length === 0 ? (
                    <div className="no-results">
                        <i className="fa-solid fa-folder-open text-6xl text-mainColor/30 mb-4"></i>
                        <h3 className="text-2xl font-bold text-textColor mb-2">No Projects Found</h3>
                        <p className="text-textColor/60 mb-6">
                            {publicEmptyCopy('emptyProjects')}
                        </p>
                        <button
                            onClick={() => {
                                setSearchQuery('');
                                setSelectedTechs([]);
                                setFilter('all');
                            }}
                            className="reset-filters-btn"
                        >
                            <i className="fa-solid fa-refresh mr-2"></i>
                            Reset Filters
                        </button>
                    </div>
                ) : (
                    <>
                        {/* Results Count */}
                        <div className="results-count">
                            Showing <span className="text-mainColor font-semibold">{filteredAndSortedProjects.length}</span> {filteredAndSortedProjects.length === 1 ? 'project' : 'projects'}
                        </div>

                        {/* Phase 46 — grid view scrolls inside a five-row box so the
                            page height stays predictable as the catalogue grows.
                            List and masonry views keep their natural height. */}
                        <div
                            className={`projects-grid view-mode-${viewMode}${viewMode === 'grid' ? ' projects-grid--scroll' : ''}`}
                            {...(viewMode === 'grid' ? {
                                style: { '--projects-viewport-max': projectsViewportMax },
                                tabIndex: 0,
                                role: 'region',
                                'aria-label': `Projects grid, five rows visible, ${filteredAndSortedProjects.length} ${filteredAndSortedProjects.length === 1 ? 'project' : 'projects'}`
                            } : {})}
                        >
                            {filteredAndSortedProjects.map((project, index) => (
                                <ProjectCard
                                    key={project.id}
                                    project={project}
                                    index={index}
                                    isFavorite={favorites.includes(project.id)}
                                    onToggleFavorite={() => toggleFavorite(project.id)}
                                    onViewDetails={(proj) => {
                                        setSelectedProject(proj);
                                        incrementViews(proj.id);
                                    }}
                                    onImageClick={(img) => setLightboxImage(img)}
                                    viewMode={viewMode}
                                    likes={project.likes || 0}
                                    onIncrementLikes={() => incrementLikes(project.id)}
                                    onShare={shareProject}
                                />
                            ))}
                        </div>
                    </>
                )}
                    </>
                )}
            </div>

            {/* Tech Stack Showcase */}
            {allTechnologies.length > 0 && (
                <div className="tech-showcase max-w-7xl mx-auto mt-20">
                    <div className="flex items-center justify-between mb-8">
                        <h3 className="text-3xl font-bold text-textColor">
                            Technologies I <span className="gradient-text">Master</span>
                        </h3>
                        <button
                            onClick={() => setTechShowcaseCollapsed(!techShowcaseCollapsed)}
                            className="flex items-center gap-2 px-4 py-2 rounded-full bg-mainColor/10 border border-mainColor/30 text-textColor hover:bg-mainColor/20 transition-all duration-300"
                        >
                            <i className={`fa-solid fa-chevron-${techShowcaseCollapsed ? 'down' : 'up'} transition-transform duration-300`}></i>
                            <span className="text-sm">{techShowcaseCollapsed ? 'Show' : 'Hide'}</span>
                        </button>
                    </div>
                    {!techShowcaseCollapsed && (
                    <div className="tech-grid">
                        {allTechnologies.map((tech, index) => {
                            const projectCount = projects.filter(p => 
                                p.technologies?.includes(tech)
                            ).length;
                            return (
                                <div
                                    key={index}
                                    className="tech-item"
                                    style={{ animationDelay: `${index * 0.05}s` }}
                                    onClick={() => {
                                        if (selectedTechs.includes(tech)) {
                                            setSelectedTechs(prev => prev.filter(t => t !== tech));
                                        } else {
                                            setSelectedTechs(prev => [...prev, tech]);
                                        }
                                    }}
                                >
                                    <div className={`tech-icon ${selectedTechs.includes(tech) ? 'selected' : ''}`}>
                                        {tech.charAt(0)}
                                    </div>
                                    <div className="tech-name">{tech}</div>
                                    <div className="tech-count">{projectCount} {projectCount === 1 ? 'project' : 'projects'}</div>
                                </div>
                            );
                        })}
                    </div>
                    )}
                </div>
            )}

            {/* Call to Action */}
            <div className="cta-section max-w-4xl mx-auto mt-20" data-reveal>
                <div className="cta-card">
                    <div className="cta-content">
                        <h3 className="text-3xl md:text-4xl font-bold text-textColor mb-4">
                            Have a Project in Mind?
                        </h3>
                        <p className="text-textColor/70 text-lg mb-8">
                            Let's collaborate and bring your ideas to life with cutting-edge technology
                        </p>
                        <div className="flex flex-wrap gap-4 justify-center">
                            <a
                                href="#contact"
                                className="cta-btn cta-btn-primary"
                            >
                                <i className="fa-solid fa-paper-plane mr-2"></i>
                                Get In Touch
                            </a>
                            <a
                                href="https://github.com/"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="cta-btn cta-btn-secondary"
                            >
                                <i className="fa-brands fa-github mr-2"></i>
                                View All Projects
                            </a>
                        </div>
                    </div>
                    <div className="cta-decoration">
                        <div className="decoration-circle"></div>
                        <div className="decoration-circle"></div>
                        <div className="decoration-circle"></div>
                    </div>
                </div>
            </div>

            {/* Modals */}
            {selectedProject && (
                <ProjectModal
                    project={selectedProject}
                    onClose={() => setSelectedProject(null)}
                    onImageClick={(img) => setLightboxImage(img)}
                    onProjectUpdate={(updatedProject) => {
                        setProjects(prev => prev.map(p => 
                            p.id === updatedProject.id ? updatedProject : p
                        ));
                        setSelectedProject(updatedProject);
                    }}
                />
            )}

            {lightboxImage && (
                <ImageLightbox
                    image={lightboxImage}
                    images={selectedProject?.images || []}
                    onClose={() => setLightboxImage(null)}
                />
            )}
        </section>
    );
};

export default Projects;