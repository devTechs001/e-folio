const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');

// An uncaught exception leaves the process in an undefined state. Log it and
// let the process supervisor restart a clean instance instead of serving
// requests from a half-broken one.
process.on('unhandledRejection', (reason) => {
    console.error('[fatal] Unhandled rejection:', reason?.stack || reason?.message || reason);
});
process.on('uncaughtException', (err) => {
    console.error('[fatal] Uncaught exception:', err?.stack || err?.message || err);
    server.close(() => process.exit(1));
    setTimeout(() => process.exit(1), 3000).unref();
});

// Load environment variables
dotenv.config();

// Import handlers
const chatHandler = require('./socket/chat.handler.enhanced');
const connectDB = require('./config/database');
const keyRotator = require('./services/keyRotator.service');
const Education = require('./models/Education');
const Interests = require('./models/Interests');
const UserModel = require('./models/User.model');
const security = require('./config/security');
const { apiLimiter } = require('./middleware/rateLimitMiddleware');
const { registerTrackingRealtime } = require('./socket/tracking.handler');
const { registerNotificationsRealtime } = require('./socket/notifications.handler');
const { dropStaleIndexes } = require('./services/indexMaintenance.service');

// Import routes
const authRoutes = require('./routes/auth.routes');
const collaborationRoutes = require('./routes/collaboration.routes');
const collaborationRequestsRoutes = require('./routes/collaboration-requests.routes');
const collaboratorsRoutes = require('./routes/collaborators.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const skillsRoutes = require('./routes/skills.routes');
const projectsRoutes = require('./routes/projects.routes');
// Phase 42 — the Lab is its own module with its own collection and routes.
const labRoutes = require('./routes/lab.routes');
const publicRoutes = require('./routes/public.routes');
const chatRoutes = require('./routes/chat.routes');
const aiRoutes = require('./routes/ai.routes');
const trackingRoutes = require('./routes/tracking.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const profileRoutes = require('./routes/profile.routes');
const settingsRoutes = require('./routes/settings.routes');
const emailRoutes = require('./routes/email.routes');
const reviewsRoutes = require('./routes/reviews.routes');
const mediaRoutes = require('./routes/media.routes');
const learningRoutes = require('./routes/learning.routes');
const educationRoutes = require('./routes/education.routes');
const interestsRoutes = require('./routes/interests.routes');
const webhooksRoutes = require('./routes/webhooks.routes');
const portfolioRoutes = require('./routes/portfolio.routes');
const testimonialsRoutes = require('./routes/testimonials.routes');
const chatbotRoutes = require('./routes/chatbot.routes');
const contactRoutes = require('./routes/contact.routes');
const netlifyFormRoutes = require('./routes/netlify-form.routes');
const notificationsRoutes = require('./routes/notifications.routes');
const workspaceRoutes = require('./routes/workspace.routes');
const cvRoutes = require('./routes/cv.routes');
const adminRoutes = require('./routes/admin.routes');
const templateRoutes = require('./routes/template.routes');
const compatRoutes = require('./routes/compat.routes');

// Create Express app and server
const app = express();
const server = http.createServer(app);

// Socket.IO CORS - Allow multiple origins
const socketAllowedOrigins = [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:3000',
    'https://e-folio-pro.netlify.app',
    'https://e-folio-pro.netlify.app/',
    'https://devtechs001.github.io'
].filter(Boolean);

const io = socketIo(server, {
    cors: {
        origin: [
            process.env.CLIENT_URL,
            'http://localhost:5173',
            'http://localhost:5174',
            'http://localhost:3000',
            'https://e-folio-pro.netlify.app',
            'https://devtechs001.github.io'
        ].filter(Boolean),
        methods: ["GET", "POST"],
        credentials: true
    }
});
global.io = io;
app.set('io', io);

const PORT = process.env.PORT || 5000;

// CORS Configuration - Allow multiple origins and handle trailing slashes
const allowedOrigins = [
    process.env.CLIENT_URL,
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:3000',
    'https://e-folio-pro.netlify.app',
    'https://e-folio-pro.netlify.app/',
    'https://devtechs001.github.io'
].filter(Boolean); // Remove undefined values

// Middleware
app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({
    origin: function (origin, callback) {
        // Allow requests with no origin (like mobile apps or curl requests)
        if (!origin) return callback(null, true);

        if (allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            console.warn(`[cors] blocked origin: ${origin}`);
            // Returning false omits CORS headers; the browser blocks the
            // response. Throwing here produced a 500 that leaked internals.
            callback(null, false);
        }
    },
    credentials: true
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Baseline abuse protection for every /api route. Per-route limiters (auth,
// tracking, exports) remain stricter than this ceiling.
app.use('/api', apiLimiter);

// Applicant documents (CVs, portfolios) are NOT under this static root: the
// collaboration upload middleware writes them to server/private/uploads and
// they are served only by the owner-authenticated /files/:filename route.
// Only public portfolio assets (review images) are exposed here.
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/portfolios', express.static(path.join(__dirname, 'public/portfolios')));

// Mount routes
app.use('/api/auth', authRoutes);
app.use('/api/collaboration', collaborationRoutes);
app.use('/api/collaboration-requests', collaborationRequestsRoutes);
app.use('/api/collaborators', collaboratorsRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/skills', skillsRoutes);
app.use('/api/projects', projectsRoutes);
// Phase 42: Lab is mounted separately. /api/lab is owner-managed,
// /api/lab/public is the public grid. Neither touches Project.
app.use('/api/lab', labRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/tracking', trackingRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/email', emailRoutes);
app.use('/api/emails', emailRoutes);
app.use('/api/reviews', reviewsRoutes);
app.use('/api/media', mediaRoutes);
app.use('/api/learning', learningRoutes);
app.use('/api/education', educationRoutes);
app.use('/api/interests', interestsRoutes);
app.use('/api/webhooks', webhooksRoutes);
app.use('/api/portfolio', portfolioRoutes);
app.use('/api/testimonials', testimonialsRoutes);
app.use('/api/chatbot', chatbotRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/netlify-form', netlifyFormRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/workspace', workspaceRoutes);
app.use('/api/cv', cvRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/templates', templateRoutes);

// Compatibility endpoints are mounted LAST so they only handle paths no
// dedicated router claimed. See server/routes/compat.routes.js.
app.use('/api', compatRoutes);


// API Routes
const configIssues = security.assertProductionConfig();

app.get('/health', (req, res) => {
    res.json({
        status: configIssues.length ? 'degraded' : 'ok',
        message: configIssues.length ? 'Server running with configuration warnings' : 'E-Folio Pro Server Running',
        timestamp: new Date(),
        version: '2.0.0',
        uptime: process.uptime(),
        ...(configIssues.length ? { configurationIssues: configIssues.length } : {})
    });
});

app.get('/api/health', (req, res) => {
    res.json({ status: 'healthy', timestamp: new Date() });
});


// Initialize Socket.io handlers
chatHandler(io);
const settingsHandler = require('./socket/settings.handler');
settingsHandler(io);
require('./socket/profile.handler')(io);
registerTrackingRealtime(io);
registerNotificationsRealtime(io);
// Unauthenticated, read-only namespace so public project counts stay in sync
// even for visitors who are not logged in.
require('./socket/public-projects.handler')(io);

// Pass Socket.IO instance to collaboration controller
const collaborationController = require('./controllers/collaboration.controller');
// collaborationController.setSocketIO(io); // Function doesn't exist

// Unknown API paths must return JSON: the frontend treats an HTML error page
// as a broken backend and falls back to mock data.
app.use('/api', (req, res) => {
    res.status(404).json({ success: false, message: 'Endpoint not found', path: req.path });
});

// Error handling (never leak stack traces or internals to clients)
app.use((err, req, res, next) => {
    console.error('[error]', err.stack || err.message || err);
    const statusCode = res.statusCode >= 400 ? res.statusCode : 500;
    const message = security.isProduction() && statusCode >= 500
        ? 'Internal server error'
        : (err.message || 'Something went wrong!');
    if (res.headersSent) return next(err);
    res.status(statusCode).json({ success: false, message });
});

// Start the HTTP server immediately. Render probes /health on every boot, so
// the process must be listening even while the database is still connecting
// (or if it is unavailable — /health still answers and the app runs degraded).
// The previous flow waited for MongoDB before binding (up to 15s of
// connection timeouts), which fails the Render health check and restart loops.
server.listen(PORT, () => {
    console.log('\n ===================================');
    console.log(` E-Folio Server Running`);
    console.log(` Port: ${PORT}`);
    console.log(` Client URL: ${process.env.CLIENT_URL || 'http://localhost:5173'}`);
    console.log(` Database: ${process.env.MONGODB_URI ? 'Atlas/Local (with fallback)' : 'Local Only'}`);
    if (configIssues.length) {
        console.warn('[security] configuration warnings:', configIssues.join('; '));
    }
    console.log(` Socket.io: Ready`);
    console.log('=====================================\n');
    keyRotator.start();
    console.log(` Free LLM API key rotator started (checking every 30 min)`);
});

// connectDB() resolves to null on failure (it never throws), so connect in
// the background and retry until the first success — after that mongoose
// handles reconnection itself. Auto-seeds move out of the boot path and run
// once, after the first successful connection.
let dbConnected = false;
const runAutoSeeds = async () => {
    // Auto-seed education & interests if empty
    try {
        const eduCount = await Education.countDocuments();
        const intCount = await Interests.countDocuments();
        if (eduCount === 0 || intCount === 0) {
            const owner = await UserModel.findOne({ role: 'owner' }).lean();
            if (owner) {
                const userId = owner._id;
                const educationData = [
                    { institution: 'Bungoma National Polytechnic', degree: 'Diploma in Computer Science', fieldOfStudy: 'Computer Science', startDate: new Date('2023-09-01'), endDate: null, currentlyStudying: true, description: 'Specializing in software development, web technologies, and computer systems.', grade: 'Ongoing', location: 'Bungoma, Kenya' },
                    { institution: 'Ayes Consults Ltd.', degree: 'ICT Essentials', fieldOfStudy: 'Information Technology', startDate: new Date('2023-03-01'), endDate: new Date('2023-07-01'), description: 'Comprehensive training in Microsoft Office Suite, computer maintenance, and essential IT skills.', grade: 'Distinction', location: 'Nairobi, Kenya' },
                    { institution: 'Google Africa', degree: 'Digital Skills Training', fieldOfStudy: 'Digital Marketing', startDate: new Date('2023-01-01'), endDate: new Date('2023-03-01'), description: 'Mastered digital marketing, online presence management, and web analytics.', grade: 'Certified', location: 'Online' },
                    { institution: 'FreeCodeCamp', degree: 'Certificate in Web Development', fieldOfStudy: 'Web Development', startDate: new Date('2022-01-01'), endDate: new Date('2023-01-01'), description: 'Full-stack web development covering HTML5, CSS3, JavaScript, React, and Node.js.', grade: 'Certified', location: 'Online' },
                    { institution: 'Coursera', degree: 'Python Programming Certification', fieldOfStudy: 'Computer Science', startDate: new Date('2022-01-01'), endDate: new Date('2022-12-01'), description: 'Advanced Python programming concepts including data structures and algorithms.', grade: 'Certified', location: 'Online' },
                    { institution: 'Musingu High School', degree: 'Secondary Education', fieldOfStudy: 'General Education', startDate: new Date('2019-01-01'), endDate: new Date('2022-11-01'), description: 'Completed secondary education with excellent grades in Mathematics, Physics, and Computer Studies.', grade: 'B+ (Plus)', location: 'Kakamega, Kenya' }
                ];
                const interestsData = [
                    { name: 'Programming', category: 'technical', level: 'expert', description: 'Passionate about solving complex problems through code.', icon: 'fas fa-code', color: 'blue' },
                    { name: 'Web Design', category: 'creative', level: 'expert', description: 'Creating visually appealing and user-friendly interfaces.', icon: 'fas fa-palette', color: 'purple' },
                    { name: 'Mobile Development', category: 'technical', level: 'advanced', description: 'Exploring mobile applications and responsive solutions.', icon: 'fas fa-mobile-alt', color: 'cyan' },
                    { name: 'AI & Machine Learning', category: 'technical', level: 'advanced', description: 'Fascinated by AI applications in solving real-world problems.', icon: 'fas fa-robot', color: 'green' },
                    { name: 'Blockchain Technology', category: 'technical', level: 'advanced', description: 'Interested in decentralized systems.', icon: 'fas fa-link', color: 'orange' },
                    { name: 'Continuous Learning', category: 'personal', level: 'expert', description: 'Committed to staying updated with latest technologies.', icon: 'fas fa-book-reader', color: 'indigo' },
                    { name: 'Community Building', category: 'social', level: 'advanced', description: 'Enjoy participating in tech communities.', icon: 'fas fa-users', color: 'pink' },
                    { name: 'Innovation', category: 'creative', level: 'expert', description: 'Passionate about creating new solutions.', icon: 'fas fa-lightbulb', color: 'yellow' },
                    { name: 'Game Development', category: 'creative', level: 'advanced', description: 'Creating interactive experiences through code.', icon: 'fas fa-gamepad', color: 'red' },
                    { name: 'Cloud Computing', category: 'technical', level: 'advanced', description: 'Building scalable cloud-based solutions.', icon: 'fas fa-cloud', color: 'teal' },
                    { name: 'Cybersecurity', category: 'technical', level: 'advanced', description: 'Ensuring digital safety in application development.', icon: 'fas fa-shield-alt', color: 'gray' },
                    { name: 'Content Creation', category: 'social', level: 'advanced', description: 'Sharing knowledge through tutorials and blogs.', icon: 'fas fa-video', color: 'rose' }
                ];
                if (eduCount === 0) {
                    await Education.insertMany(educationData.map(e => ({ ...e, userId })));
                    console.log(`🌱 Auto-seeded ${educationData.length} education entries`);
                }
                if (intCount === 0) {
                    await Interests.insertMany(interestsData.map(i => ({ ...i, userId })));
                    console.log(`🌱 Auto-seeded ${interestsData.length} interests`);
                }
            }
        }
    } catch (err) {
        console.warn('Auto-seed skipped:', err.message);
    }

    // Auto-seed premium templates if empty
    try {
        const PremiumTemplate = require('./models/PremiumTemplate');
        const templateCount = await PremiumTemplate.countDocuments();
        if (templateCount === 0) {
            const templateData = require('./seed/portfolioTemplates');
            await PremiumTemplate.insertMany(templateData);
            console.log(`🌱 Auto-seeded ${templateData.length} premium templates`);
        }
    } catch (err) {
        console.warn('Template auto-seed skipped:', err.message);
    }
};
const attemptDbConnection = async (attempt = 1) => {
    if (dbConnected) return;
    const conn = await connectDB();
    if (!conn) {
        console.warn(`⚠️  Database unavailable (attempt ${attempt}) — server keeps running degraded; retrying in 30s`);
        setTimeout(() => attemptDbConnection(attempt + 1), 30000).unref();
        return;
    }
    dbConnected = true;
    console.log(`✅ Database ready (attempt ${attempt})`);
    // Drop indexes that an older schema version left behind (self-logged,
    // never fatal) — see services/indexMaintenance.service.js.
    void dropStaleIndexes();
    await runAutoSeeds();
};
attemptDbConnection();

// Graceful shutdown: stop accepting connections, let in-flight requests
// drain, and hard-exit before the container runtime kills the process
// (Render allows 10s of grace, so the deadline is 8s). Node 18+ enables
// keep-alive by default: idle sockets and socket.io clients would otherwise
// hold server.close() open forever, so idle connections are closed
// explicitly.
const shutdown = (signal) => {
    console.log(`[shutdown] ${signal} received, closing server`);
    const forceExit = setTimeout(() => {
        console.warn('[shutdown] forcing exit — connections did not drain in time');
        process.exit(1);
    }, 8000).unref();
    server.close(() => {
        clearTimeout(forceExit);
        process.exit(0);
    });
    server.closeIdleConnections?.();
};
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

