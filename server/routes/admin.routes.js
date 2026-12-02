const express = require('express');
const router = express.Router();
const User = require('../models/User.model');
const { auth, isOwner } = require('../middleware/auth.middleware');
const rateLimit = require('express-rate-limit');
const {
    getSecurityAudit,
    getSecurityControls,
    getResources
} = require('../controllers/securityDashboard.controller');
const {
    getSystemMetrics,
    purgeServerCache,
    trackRequests
} = require('../controllers/systemMonitor.controller');

router.use(auth);
router.use(isOwner);

// The audit walks the checkout, so forced re-runs are deliberately rate limited.
const auditLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 12,
    message: { success: false, message: 'Too many audit runs. Please try again shortly.' }
});

// Owner-only Security Audit / Resources dashboard data (local & offline).
router.get('/security-audit', auditLimiter, getSecurityAudit);
router.get('/security-controls', getSecurityControls);
router.get('/resources', getResources);

// Phase 40 — system monitor and server cache purge (owner only, see router.use
// above). Metrics are read from the live process; nothing is estimated.
router.use(trackRequests);
router.get('/system', getSystemMetrics);

// Purging is cheap but repeatable, so cap how often it can be hammered.
const purgeLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 10,
    message: { success: false, message: 'Too many cache purges. Please try again shortly.' }
});
router.post('/system/cache/purge', purgeLimiter, purgeServerCache);

// List all users with activity data
router.get('/users', async (req, res) => {
    try {
        const page = Math.max(parseInt(req.query.page) || 1, 1);
        const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 100);
        const search = req.query.search || '';
        const status = req.query.status || '';

        const filter = { role: 'user' };
        if (search) {
            filter.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
                { username: { $regex: search, $options: 'i' } }
            ];
        }
        if (status === 'active') filter.isActive = true;
        if (status === 'suspended') filter.isActive = false;

        const total = await User.countDocuments(filter);
        const users = await User.find(filter)
            .select('name username email avatar role isActive isPremium cvVerified cvVerifiedAt lastLoginAt loginCount createdAt')
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit);

        res.json({
            success: true,
            data: { users, total, page, totalPages: Math.ceil(total / limit) }
        });
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch users' });
    }
});

// Suspend/activate user
router.patch('/users/:id/status', async (req, res) => {
    try {
        const { isActive } = req.body;
        if (typeof isActive !== 'boolean') {
            return res.status(400).json({ success: false, message: 'isActive must be a boolean' });
        }
        const user = await User.findByIdAndUpdate(
            req.params.id,
            { isActive, status: isActive ? 'active' : 'suspended' },
            { new: true }
        ).select('name email username isActive status');
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }
        res.json({ success: true, data: user });
    } catch (error) {
        console.error('Error updating user status:', error);
        res.status(500).json({ success: false, message: 'Failed to update user status' });
    }
});

/**
 * Phase 51 — grant or revoke CV download verification.
 *
 * Owner-only by virtue of the router-wide `auth` + `isOwner` above, which keeps
 * the standing rule intact: `admin` is a regular-user-equivalent role and does
 * not pass. Nothing here loosens `isOwner`.
 *
 * This controls downloads only. The CV itself stays readable for everyone; see
 * the note in cv.controller.js for why a view gate would be theatre.
 */
router.patch('/users/:id/cv-verification', async (req, res) => {
    try {
        const { verified } = req.body;
        if (typeof verified !== 'boolean') {
            return res.status(400).json({ success: false, message: 'verified must be a boolean' });
        }

        // You cannot verify yourself: the owner's own downloads come from the
        // owner role, and self-verification here would be a silent escalation.
        if (String(req.params.id) === String(req.user._id)) {
            return res.status(400).json({
                success: false,
                message: 'You cannot change your own CV verification.'
            });
        }

        const user = await User.findByIdAndUpdate(
            req.params.id,
            {
                cvVerified: verified,
                cvVerifiedAt: verified ? new Date() : null,
                cvVerifiedBy: verified ? req.user._id : null
            },
            { new: true }
        ).select('name email username role cvVerified cvVerifiedAt');

        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        res.json({ success: true, data: user });
    } catch (error) {
        console.error('Error updating CV verification:', error);
        res.status(500).json({ success: false, message: 'Failed to update CV verification' });
    }
});

// Delete user
router.delete('/users/:id', async (req, res) => {
    try {
        const user = await User.findByIdAndDelete(req.params.id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }
        res.json({ success: true, message: 'User deleted' });
    } catch (error) {
        console.error('Error deleting user:', error);
        res.status(500).json({ success: false, message: 'Failed to delete user' });
    }
});

// App settings (maintenance mode toggle)
router.get('/settings', async (req, res) => {
    try {
        const AppSettings = require('../models/AppSettings');
        let settings = await AppSettings.findOne();
        if (!settings) {
            settings = await AppSettings.create({});
        }
        res.json({ success: true, data: settings });
    } catch (error) {
        console.error('Error fetching settings:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch settings' });
    }
});

router.patch('/settings', async (req, res) => {
    try {
        const AppSettings = require('../models/AppSettings');
        const { maintenanceMode, allowRegistration, maintenanceMessage } = req.body;
        let settings = await AppSettings.findOne();
        if (!settings) {
            settings = new AppSettings();
        }
        const prevMaintenance = settings.maintenanceMode;
        if (typeof maintenanceMode === 'boolean') settings.maintenanceMode = maintenanceMode;
        if (typeof allowRegistration === 'boolean') settings.allowRegistration = allowRegistration;
        if (maintenanceMessage) settings.maintenanceMessage = maintenanceMessage;
        settings.updatedBy = req.user._id;
        settings.updatedAt = new Date();
        await settings.save();

        // Notify all connected users about settings change
        if (global.io) {
            global.io.emit('settings:updated', settings.toObject());

            if (typeof maintenanceMode === 'boolean' && maintenanceMode !== prevMaintenance) {
                const notification = {
                    type: 'system_alert',
                    title: '🔧 Maintenance Update',
                    message: maintenanceMode
                        ? '🛠️ The system is entering maintenance mode. Some features may be temporarily unavailable.'
                        : '✅ Maintenance mode has been disabled. All features are back to normal.',
                    severity: maintenanceMode ? 'warning' : 'success',
                    timestamp: new Date()
                };
                global.io.emit('notification', notification);
            }
        }

        res.json({ success: true, data: settings });
    } catch (error) {
        console.error('Error updating settings:', error);
        res.status(500).json({ success: false, message: 'Failed to update settings' });
    }
});

// Online users (active in last 15 min)
router.get('/users/online', async (req, res) => {
    try {
        const fifteenMinAgo = new Date(Date.now() - 15 * 60 * 1000);
        const onlineUsers = await User.find({
            lastLoginAt: { $gte: fifteenMinAgo },
            isActive: true
        }).select('name username email avatar lastLoginAt role');
        res.json({ success: true, data: onlineUsers });
    } catch (error) {
        console.error('Error fetching online users:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch online users' });
    }
});

// Registration analytics
router.get('/analytics/registrations', async (req, res) => {
    try {
        const days = parseInt(req.query.days) || 30;
        const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

        const registrations = await User.aggregate([
            { $match: { createdAt: { $gte: since }, role: 'user' } },
            { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
            { $sort: { _id: 1 } }
        ]);

        const today = new Date();
        const dateMap = {};
        for (let i = 0; i < days; i++) {
            const d = new Date(today);
            d.setDate(d.getDate() - (days - 1 - i));
            const key = d.toISOString().split('T')[0];
            dateMap[key] = 0;
        }
        registrations.forEach(r => { dateMap[r._id] = (dateMap[r._id] || 0) + r.count; });

        const totalUsers = await User.countDocuments({ role: 'user' });
        const lastWeek = await User.countDocuments({ role: 'user', createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } });

        // Active sessions via tracking
        let activeSessions = 0;
        let todayPageViews = 0;
        try {
            const TrackingSession = require('../models/TrackingSession');
            activeSessions = await TrackingSession.countDocuments({
                isActive: true,
                lastActivity: { $gte: new Date(Date.now() - 30 * 60 * 1000) }
            });
            todayPageViews = await TrackingSession.countDocuments({
                lastActivity: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
            });
        } catch (e) { /* tracking not available */ }

        res.json({
            success: true,
            data: {
                totalUsers,
                lastWeek,
                activeSessions,
                todayPageViews,
                dailyData: Object.entries(dateMap).map(([date, count]) => ({ date, count }))
            }
        });
    } catch (error) {
        console.error('Error fetching registration analytics:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch analytics' });
    }
});

// System health
router.get('/health', async (req, res) => {
    try {
        const mongoose = require('mongoose');
        const os = require('os');

        const dbState = mongoose.connection.readyState;
        const dbStatus = ['disconnected', 'connected', 'connecting', 'disconnecting'];

        let trackingCount = 0;
        try {
            const TrackingSession = require('../models/TrackingSession');
            trackingCount = await TrackingSession.countDocuments({ isActive: true, lastActivity: { $gte: new Date(Date.now() - 30 * 60 * 1000) } });
        } catch (e) { /* ignore */ }

        res.json({
            success: true,
            data: {
                database: dbStatus[dbState] || 'unknown',
                uptime: process.uptime(),
                memory: { free: os.freemem(), total: os.totalmem(), usage: ((1 - os.freemem() / os.totalmem()) * 100).toFixed(1) },
                cpu: os.cpus().length,
                platform: os.platform(),
                nodeVersion: process.version,
                activeTrackingSessions: trackingCount,
                timestamp: new Date().toISOString()
            }
        });
    } catch (error) {
        console.error('Error fetching system health:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch system health' });
    }
});

// Recent activity log
router.get('/activity', async (req, res) => {
    try {
        const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 100);

        // Get recent user registrations and logins
        const registrations = await User.find({ role: 'user' })
            .sort({ createdAt: -1 })
            .limit(limit)
            .select('name username email createdAt lastLoginAt isActive');

        const activity = registrations.map(u => {
            const activities = [];
            activities.push({
                type: 'registered',
                user: { name: u.name, username: u.username, email: u.email },
                timestamp: u.createdAt,
                detail: 'Created an account'
            });
            if (u.lastLoginAt && u.lastLoginAt > u.createdAt) {
                activities.push({
                    type: 'login',
                    user: { name: u.name, username: u.username },
                    timestamp: u.lastLoginAt,
                    detail: 'Logged in'
                });
            }
            return activities;
        }).flat().sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, limit);

        res.json({ success: true, data: activity });
    } catch (error) {
        console.error('Error fetching activity:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch activity' });
    }
});

module.exports = router;
