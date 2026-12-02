// components/ReviewForm.jsx
//
// Phase 61 — themed "Leave a Review" modal. The site is fixed-dark and
// theme-driven (Tailwind's dark-variant class is never applied, so the
// component's old light-first markup — white surfaces, hardcoded gray
// type colours, blue→purple gradient buttons — used to render as a
// white, off-palette sheet over the dark page). This markup now uses only
// the document
// theme tokens set by ThemeContext: --surface-color (shells), --bgColor
// (inputs/panels), --textColor / --text-secondary (type), --border-color
// (dividers) and --mainColor (accents: progress fill, Next/Submit, links,
// rings). Red stays for validation errors and green for the success state
// (semantic colours, same policy as ReviewFloatingButton). Pinned by
// tests/review-modal-theme.test.mjs.
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Star, Send, X, CheckCircle, Upload, Trash2, Image as ImageIcon,
    AlertCircle, Smile, ThumbsUp, Award, Zap, Sparkles, Heart,
    FileText, Camera, Paperclip, User, Mail, MessageSquare
} from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from './NotificationSystem';
import apiService from '../services/api.service';
import { submitReview, flushReviewOutbox, subscribeReviewsChanged } from '../utils/reviewOutbox';

const ReviewForm = ({ onClose, onSuccess, projectId = null }) => {
    const { theme } = useTheme();
    const { user, isAuthenticated } = useAuth();
    const { success: showSuccess, error: showError } = useNotifications();
    
    const [formData, setFormData] = useState({
        name: user?.name || '',
        email: user?.email || '',
        rating: 0,
        title: '',
        comment: '',
        categories: {
            design: 0,
            functionality: 0,
            performance: 0,
            support: 0
        },
        recommend: true,
        projectId: projectId
    });

    const [hoveredRating, setHoveredRating] = useState(0);
    const [hoveredCategory, setHoveredCategory] = useState({ category: '', value: 0 });
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState({});
    const [attachments, setAttachments] = useState([]);
    const [uploadProgress, setUploadProgress] = useState({});
    const [currentStep, setCurrentStep] = useState(1);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    
    const fileInputRef = useRef(null);

    // A review queued while the backend was down is retried as soon as this
    // page is opened or the connection returns. Queued reviews are never
    // rendered as published social proof.
    useEffect(() => {
        const retry = () => { void flushReviewOutbox(); };
        retry();
        window.addEventListener('online', retry);
        const unsubscribe = subscribeReviewsChanged(retry);
        return () => {
            window.removeEventListener('online', retry);
            unsubscribe();
        };
    }, []);
    const totalSteps = 3;

    const emojis = ['😊', '😃', '😍', '👍', '👏', '🎉', '💯', '⭐', '🔥', '💪', '✨', '🚀'];

    // Validation
    const validateField = (name, value) => {
        const errors = {};
        
        switch(name) {
            case 'name':
                if (!value || value.trim().length < 2) {
                    errors.name = 'Name must be at least 2 characters';
                }
                break;
            case 'email':
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (value && !emailRegex.test(value)) {
                    errors.email = 'Please enter a valid email address';
                }
                break;
            case 'rating':
                if (!value || value < 1 || value > 5) {
                    errors.rating = 'Please select a rating';
                }
                break;
            case 'title':
                if (value && value.length > 100) {
                    errors.title = 'Title must be less than 100 characters';
                }
                break;
            case 'comment':
                if (!value || value.trim().length < 10) {
                    errors.comment = 'Review must be at least 10 characters';
                } else if (value.length > 1000) {
                    errors.comment = 'Review must be less than 1000 characters';
                }
                break;
        }
        
        return errors;
    };

    const handleBlur = (name) => {
        setTouched(prev => ({ ...prev, [name]: true }));
        const error = validateField(name, formData[name]);
        if (error) {
            setErrors(prev => ({ ...prev, [name]: error }));
        }
    };

    const handleFieldChange = (name, value) => {
        setFormData(prev => ({ ...prev, [name]: value }));
        
        // Clear error when user starts typing
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: '' }));
        }
    };

    const handleFileUpload = async (files) => {
        const fileArray = Array.from(files);
        
        for (const file of fileArray) {
            // Validate file size (5MB limit)
            if (file.size > 5 * 1024 * 1024) {
                showError(`${file.name} is too large. Maximum size is 5MB`);
                continue;
            }

            // Validate file type (images only)
            if (!file.type.startsWith('image/')) {
                showError(`${file.name} is not a valid image`);
                continue;
            }

            try {
                setUploadProgress(prev => ({ ...prev, [file.name]: 0 }));
                
                const response = await apiService.uploadReviewAttachment(file);
                
                if (response.success) {
                    setAttachments(prev => [...prev, {
                        url: response.url,
                        fileName: response.fileName || file.name,
                        fileSize: response.fileSize || file.size
                    }]);
                } else {
                    showError(`Failed to upload ${file.name}`);
                }
            } catch (error) {
                console.error('Upload error:', error);
                showError(`Error uploading ${file.name}`);
            } finally {
                setUploadProgress(prev => ({ ...prev, [file.name]: null }));
            }
        }
    };

    const removeAttachment = (index) => {
        setAttachments(prev => prev.filter((_, i) => i !== index));
    };

    const validateStep = (step) => {
        const stepErrors = {};
        
        if (step === 1) {
            const nameError = validateField('name', formData.name);
            const emailError = validateField('email', formData.email);
            const ratingError = validateField('rating', formData.rating);
            
            if (nameError) stepErrors.name = nameError;
            if (emailError) stepErrors.email = emailError;
            if (ratingError) stepErrors.rating = ratingError;
        } else if (step === 2) {
            const commentError = validateField('comment', formData.comment);
            if (commentError) stepErrors.comment = commentError;
        }

        setErrors(stepErrors);
        return Object.keys(stepErrors).length === 0;
    };

    const handleNext = () => {
        if (validateStep(currentStep)) {
            setCurrentStep(prev => Math.min(prev + 1, totalSteps));
        }
    };

    const handleBack = () => {
        setCurrentStep(prev => Math.max(prev - 1, 1));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Validate all steps
        const allValid = validateStep(1) && validateStep(2);
        if (!allValid) {
            showError('Please fill in all required fields correctly');
            setCurrentStep(1);
            return;
        }

        try {
            setSubmitting(true);
            // Only send fields the API persists. The model uses `support`;
            // slug project ids from saved copies are omitted, and attachments
            // are never part of a review document.
            const payload = {
                name: String(formData.name || '').trim(),
                email: String(formData.email || '').trim(),
                rating: Number(formData.rating),
                title: String(formData.title || '').trim(),
                comment: String(formData.comment || '').trim(),
                categories: formData.categories,
                recommend: formData.recommend,
                projectId: /^[0-9a-fA-F]{24}$/.test(String(formData.projectId || ''))
                    ? formData.projectId
                    : undefined
            };
            const result = await submitReview(payload);

            if (!result.success) {
                showError(result.message);
                return;
            }

            setSubmitted(true);
            showSuccess(result.message);
            setTimeout(() => {
                onSuccess?.();
                onClose();
            }, 2000);
        } catch (error) {
            console.error('Review submission error:', error);
            showError('Error submitting review. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    const insertEmoji = (emoji) => {
        setFormData(prev => ({
            ...prev,
            comment: prev.comment + emoji
        }));
        setShowEmojiPicker(false);
    };


const StarRating = ({ value, onChange, size = 32, label = '' }) => {
        const [hoveredStar, setHoveredStar] = useState(0);
        const displayValue = hoveredStar || value;
        
        return (
            <div className="flex flex-col items-center space-y-2">
                {label && (
                    <span className="text-sm font-medium text-[var(--text-secondary)]">
                        {label}
                    </span>
                )}
                <div className="flex space-x-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <motion.button
                            key={star}
                            type="button"
                            className={`transition-all duration-200 ${
                                star <= displayValue 
                                    ? 'text-yellow-400 scale-110' 
                                    : 'text-[var(--text-secondary)] opacity-50 hover:opacity-80'
                            }`}
                            whileHover={{ scale: 1.2 }}
                            whileTap={{ scale: 0.9 }}
                            onMouseEnter={() => setHoveredStar(star)}
                            onMouseLeave={() => setHoveredStar(0)}
                            onClick={() => onChange(star)}
                        >
                            <Star 
                                size={size} 
                                fill={star <= displayValue ? 'currentColor' : 'none'}
                                className="drop-shadow-sm"
                            />
                        </motion.button>
                    ))}
                </div>
                {value > 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-xs text-[var(--text-secondary)]"
                    >
                        {value === 5 && 'Excellent!'}
                        {value === 4 && 'Great!'}
                        {value === 3 && 'Good'}
                        {value === 2 && 'Fair'}
                        {value === 1 && 'Needs Improvement'}
                    </motion.div>
                )}
            </div>
        );
    };

    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    };

    const getStepTitle = (step) => {
        switch (step) {
            case 1: return 'Basic Information';
            case 2: return 'Your Review';
            case 3: return 'Details & Submit';
            default: return '';
        }
    };

    // Success Screen
    if (submitted) {
        return (
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onClose}
                className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[10000] p-4"
            >
                <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', damping: 20 }}
                    className="bg-[var(--surface-color)] rounded-2xl p-10 text-center max-w-md shadow-2xl relative overflow-hidden"
                >
                    {/* Confetti effect */}
                    {[...Array(6)].map((_, i) => (
                        <motion.div
                            key={i}
                            initial={{ 
                                x: 0, 
                                y: 0, 
                                rotate: 0,
                                scale: 0
                            }}
                            animate={{
                                x: (Math.random() - 0.5) * 200,
                                y: -Math.random() * 200 - 50,
                                rotate: Math.random() * 360,
                                scale: [0, 1, 0]
                            }}
                            transition={{
                                duration: 1.5,
                                delay: i * 0.1,
                                repeat: Infinity,
                                repeatDelay: 3
                            }}
                            className="absolute"
                            style={{
                                top: '50%',
                                left: '50%',
                                width: '10px',
                                height: '10px',
                                backgroundColor: ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'][i],
                                borderRadius: '50%'
                            }}
                        />
                    ))}
                    
                    <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1, rotate: 360 }}
                        transition={{ delay: 0.2, type: 'spring' }}
                        className="w-20 h-20 mx-auto mb-6 rounded-full bg-green-500/15 flex items-center justify-center"
                    >
                        <CheckCircle size={48} className="text-green-500" />
                    </motion.div>
                    <motion.h2 
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.3 }}
                        className="text-3xl font-bold text-[var(--textColor)] mb-3"
                    >
                        Thank You! 🎉
                    </motion.h2>
                    <motion.p 
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.4 }}
                        className="text-[var(--text-secondary)] mb-2"
                    >
                        Your review has been submitted successfully!
                    </motion.p>
                    <motion.p 
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.5 }}
                        className="text-sm text-[var(--text-secondary)]"
                    >
                        It will be published after moderation.
                    </motion.p>
                </motion.div>
            </motion.div>
        );
    }

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onClose}
                className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[10000] p-4 overflow-y-auto"
            >
                <motion.div
                    initial={{ scale: 0.9, y: 20 }}
                    animate={{ scale: 1, y: 0 }}
                    exit={{ scale: 0.9, y: 20 }}
                    onClick={(e) => e.stopPropagation()}
                    className="bg-[var(--surface-color)] rounded-2xl w-full max-w-2xl shadow-2xl border border-[var(--border-color)] my-8"
                >
                    {/* Header */}
                    <div className="flex items-center justify-between p-6 border-b border-[var(--border-color)]">
                        <div>
                            <h2 className="text-2xl font-bold text-[var(--textColor)] flex items-center gap-2">
                                <Sparkles className="text-yellow-500" size={24} />
                                Leave a Review
                            </h2>
                            <p className="text-sm text-[var(--text-secondary)] mt-1">
                                Step {currentStep} of {totalSteps}: {getStepTitle(currentStep)}
                            </p>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2 hover:bg-[var(--bgColor)] rounded-lg transition-colors"
                        >
                            <X size={24} className="text-[var(--text-secondary)]" />
                        </button>
                    </div>

                    {/* Progress Bar */}
                    <div className="px-6 pt-4">
                        <div className="h-2 bg-[var(--bgColor)] rounded-full overflow-hidden">
                            <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${(currentStep / totalSteps) * 100}%` }}
                                className="h-full bg-[var(--mainColor)]"
                            />
                        </div>
                    </div>

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="p-6">
                        <AnimatePresence mode="wait">
                            {/* Step 1: Basic Info */}
                            {currentStep === 1 && (
                                <motion.div
                                    key="step1"
                                    initial={{ x: 20, opacity: 0 }}
                                    animate={{ x: 0, opacity: 1 }}
                                    exit={{ x: -20, opacity: 0 }}
                                    className="space-y-6"
                                >
                                    {/* Name & Email */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-semibold text-[var(--text-secondary)] mb-2">
                                                <User size={16} className="inline mr-1" />
                                                Your Name *
                                            </label>
                                            <input
                                                type="text"
                                                value={formData.name}
                                                onChange={(e) => handleFieldChange('name', e.target.value)}
                                                onBlur={() => handleBlur('name')}
                                                className={`w-full px-4 py-3 bg-[var(--bgColor)] border-[var(--border-color)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--mainColor)] transition-all ${
                                                    errors.name && touched.name
                                                        ? 'border-red-500'
                                                        : 'border-[var(--border-color)]'
                                                }`}
                                                placeholder="John Doe"
                                            />
                                            {errors.name && touched.name && (
                                                <p className="mt-1 text-sm text-red-500 flex items-center gap-1">
                                                    <AlertCircle size={14} />
                                                    {errors.name}
                                                </p>
                                            )}
                                        </div>

                                        <div>
                                            <label className="block text-sm font-semibold text-[var(--text-secondary)] mb-2">
                                                <Mail size={16} className="inline mr-1" />
                                                Email (Optional)
                                            </label>
                                            <input
                                                type="email"
                                                value={formData.email}
                                                onChange={(e) => handleFieldChange('email', e.target.value)}
                                                onBlur={() => handleBlur('email')}
                                                className={`w-full px-4 py-3 bg-[var(--bgColor)] border-[var(--border-color)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--mainColor)] transition-all ${
                                                    errors.email && touched.email
                                                        ? 'border-red-500'
                                                        : 'border-[var(--border-color)]'
                                                }`}
                                                placeholder="john@example.com"
                                            />
                                            {errors.email && touched.email && (
                                                <p className="mt-1 text-sm text-red-500 flex items-center gap-1">
                                                    <AlertCircle size={14} />
                                                    {errors.email}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Overall Rating */}
                                    <div>
                                        <label className="block text-sm font-semibold text-[var(--text-secondary)] mb-3">
                                            <Award size={16} className="inline mr-1" />
                                            Overall Rating *
                                        </label>
                                        <div className="flex flex-col items-center justify-center p-6 bg-[var(--bgColor)] rounded-xl border border-[var(--border-color)]">
                                            <StarRating
                                                value={formData.rating}
                                                onChange={(rating) => handleFieldChange('rating', rating)}
                                                size={40}
                                            />
                                            {formData.rating > 0 && (
                                                <motion.p
                                                    initial={{ opacity: 0, y: 10 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    className="mt-3 text-sm font-medium text-[var(--text-secondary)]"
                                                >
                                                    {formData.rating === 5 && '🎉 Excellent!'}
                                                    {formData.rating === 4 && '😊 Great!'}
                                                    {formData.rating === 3 && '👍 Good'}
                                                    {formData.rating === 2 && '😐 Fair'}
                                                    {formData.rating === 1 && '😔 Poor'}
                                                </motion.p>
                                            )}
                                        </div>
                                        {errors.rating && touched.rating && (
                                            <p className="mt-2 text-sm text-red-500 flex items-center gap-1">
                                                <AlertCircle size={14} />
                                                {errors.rating}
                                            </p>
                                        )}
                                    </div>

                                    {/* Recommend */}
                                    <div className="flex items-center gap-3 p-4 bg-[var(--mainColor)]/10 rounded-xl border border-[var(--mainColor)]/30">
                                        <input
                                            type="checkbox"
                                            id="recommend"
                                            checked={formData.recommend}
                                            onChange={(e) => handleFieldChange('recommend', e.target.checked)}
                                            className="w-5 h-5 accent-[var(--mainColor)] rounded focus:outline-none"
                                        />
                                        <label htmlFor="recommend" className="text-sm font-medium text-[var(--text-secondary)] cursor-pointer flex items-center gap-2">
                                            <ThumbsUp size={16} className="text-[var(--mainColor)]" />
                                            I would recommend this to others
                                        </label>
                                    </div>
                                </motion.div>
                            )}

                            {/* Step 2: Review Content */}
                            {currentStep === 2 && (
                                <motion.div
                                    key="step2"
                                    initial={{ x: 20, opacity: 0 }}
                                    animate={{ x: 0, opacity: 1 }}
                                    exit={{ x: -20, opacity: 0 }}
                                    className="space-y-6"
                                >
                                    {/* Title */}
                                    <div>
                                        <label className="block text-sm font-semibold text-[var(--text-secondary)] mb-2">
                                            <MessageSquare size={16} className="inline mr-1" />
                                            Review Title
                                        </label>
                                        <input
                                            type="text"
                                            value={formData.title}
                                            onChange={(e) => handleFieldChange('title', e.target.value)}
                                            className="w-full px-4 py-3 bg-[var(--bgColor)] border border-[var(--border-color)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--mainColor)]"
                                            placeholder="Sum up your experience in a few words"
                                        />
                                    </div>

                                    {/* Comment */}
                                    <div>
                                        <div className="flex items-center justify-between mb-2">
                                            <label className="block text-sm font-semibold text-[var(--text-secondary)]">
                                                <FileText size={16} className="inline mr-1" />
                                                Your Review *
                                            </label>
                                            <button
                                                type="button"
                                                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                                                className="p-1 hover:bg-[var(--bgColor)] rounded transition-colors"
                                            >
                                                <Smile size={18} className="text-[var(--text-secondary)]" />
                                            </button>
                                        </div>

                                        {/* Emoji Picker */}
                                        {showEmojiPicker && (
                                            <div className="mb-2 p-3 bg-[var(--bgColor)] rounded-lg border border-[var(--border-color)]">
                                                <div className="flex flex-wrap gap-2">
                                                    {emojis.map(emoji => (
                                                        <button
                                                            key={emoji}
                                                            type="button"
                                                            onClick={() => insertEmoji(emoji)}
                                                            className="text-2xl hover:bg-[var(--bgColor)] rounded p-2 transition-colors"
                                                        >
                                                            {emoji}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        <textarea
                                            value={formData.comment}
                                            onChange={(e) => handleFieldChange('comment', e.target.value)}
                                            onBlur={() => handleBlur('comment')}
                                            rows={6}
                                            className={`w-full px-4 py-3 bg-[var(--bgColor)] border-[var(--border-color)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--mainColor)] resize-none transition-all ${
                                                errors.comment && touched.comment
                                                    ? 'border-red-500'
                                                    : 'border-[var(--border-color)]'
                                            }`}
                                            placeholder="Share your detailed thoughts about the portfolio... What did you like? What could be improved?"
                                        />
                                        <div className="flex justify-between items-center mt-2">
                                            {errors.comment && touched.comment ? (
                                                <p className="text-sm text-red-500 flex items-center gap-1">
                                                    <AlertCircle size={14} />
                                                    {errors.comment}
                                                </p>
                                            ) : (
                                                <p className="text-sm text-[var(--text-secondary)]">
                                                    Minimum 10 characters
                                                </p>
                                            )}
                                            <span className={`text-sm ${
                                                formData.comment.length > 1000 
                                                    ? 'text-red-500' 
                                                    : 'text-[var(--text-secondary)]'
                                            }`}>
                                                {formData.comment.length}/1000
                                            </span>
                                        </div>
                                    </div>

                                    {/* File Upload */}
                                    <div>
                                        <label className="block text-sm font-semibold text-[var(--text-secondary)] mb-2">
                                            <ImageIcon size={16} className="inline mr-1" />
                                            Attachments (Optional)
                                        </label>
                                        <div className="border-2 border-dashed border-[var(--border-color)] rounded-xl p-6 text-center hover:border-[var(--mainColor)] transition-colors">
                                            <input
                                                ref={fileInputRef}
                                                type="file"
                                                multiple
                                                accept="image/*"
                                                onChange={(e) => handleFileUpload(e.target.files)}
                                                className="hidden"
                                            />
                                            <Upload size={32} className="mx-auto mb-2 text-[var(--text-secondary)]" />
                                            <button
                                                type="button"
                                                onClick={() => fileInputRef.current?.click()}
                                                className="text-[var(--mainColor)] hover:underline font-medium"
                                            >
                                                Click to upload images
                                            </button>
                                            <p className="text-sm text-[var(--text-secondary)] mt-1">
                                                PNG, JPG, GIF up to 5MB
                                            </p>
                                        </div>

                                        {/* Upload Progress */}
                                        {Object.entries(uploadProgress).map(([fileName, progress]) => (
                                            <div key={fileName} className="mt-3">
                                                <div className="flex items-center justify-between text-sm mb-1">
                                                    <span className="text-[var(--text-secondary)]">{fileName}</span>
                                                    <span className="text-[var(--mainColor)]">{progress}%</span>
                                                </div>
                                                <div className="h-2 bg-[var(--bgColor)] rounded-full overflow-hidden">
                                                    <div 
                                                        className="h-full bg-[var(--mainColor)] transition-all duration-300"
                                                        style={{ width: `${progress}%` }}
                                                    />
                                                </div>
                                            </div>
                                        ))}

                                        {/* Uploaded Files */}
                                        {attachments.length > 0 && (
                                            <div className="mt-4 space-y-2">
                                                {attachments.map((file, index) => (
                                                    <div
                                                        key={index}
                                                        className="flex items-center justify-between p-3 bg-[var(--bgColor)] rounded-lg"
                                                    >
                                                        <div className="flex items-center gap-3">
                                                            <ImageIcon size={20} className="text-[var(--mainColor)]" />
                                                            <div>
                                                                <p className="text-sm font-medium text-[var(--textColor)]">
                                                                    {file.name}
                                                                </p>
                                                                <p className="text-xs text-[var(--text-secondary)]">
                                                                    {formatFileSize(file.size)}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() => removeAttachment(index)}
                                                            className="p-1 hover:bg-red-500/10 rounded transition-colors"
                                                        >
                                                            <Trash2 size={16} className="text-red-600" />
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </motion.div>
                            )}

                            {/* Step 3: Category Ratings */}
                            {currentStep === 3 && (
                                <motion.div
                                    key="step3"
                                    initial={{ x: 20, opacity: 0 }}
                                    animate={{ x: 0, opacity: 1 }}
                                    exit={{ x: -20, opacity: 0 }}
                                    className="space-y-6"
                                >
                                    <div>
                                        <label className="block text-sm font-semibold text-[var(--text-secondary)] mb-4">
                                            <Zap size={16} className="inline mr-1" />
                                            Detailed Ratings (Optional)
                                        </label>
                                        <p className="text-sm text-[var(--text-secondary)] mb-4">
                                            Help us improve by rating specific aspects
                                        </p>
                                        <div className="space-y-4">
                                            {Object.entries(formData.categories).map(([category, value]) => (
                                                <div
                                                    key={category}
                                                    className="p-4 bg-[var(--bgColor)] rounded-xl border border-[var(--border-color)]"
                                                >
                                                    <div className="flex items-center justify-between mb-3">
                                                        <span className="text-sm font-semibold text-[var(--textColor)] capitalize">
                                                            {category}
                                                        </span>
                                                        {value > 0 && (
                                                            <span className="text-sm text-[var(--text-secondary)]">
                                                                {value}/5
                                                            </span>
                                                        )}
                                                    </div>
                                                    <StarRating
                                                        value={value}
                                                        onChange={(rating) => setFormData({
                                                            ...formData,
                                                            categories: { ...formData.categories, [category]: rating }
                                                        })}
                                                        size={24}
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Review Summary */}
                                    <div className="p-4 bg-[var(--mainColor)]/10 rounded-xl border border-[var(--mainColor)]/30">
                                        <h4 className="text-sm font-semibold text-[var(--textColor)] mb-3 flex items-center gap-2">
                                            <Heart className="text-red-500" size={16} />
                                            Review Summary
                                        </h4>
                                        <div className="space-y-2 text-sm">
                                            <p className="text-[var(--text-secondary)]">
                                                <strong>Name:</strong> {formData.name}
                                            </p>
                                            <p className="text-[var(--text-secondary)]">
                                                <strong>Rating:</strong> {'⭐'.repeat(formData.rating)}
                                            </p>
                                            {formData.title && (
                                                <p className="text-[var(--text-secondary)]">
                                                    <strong>Title:</strong> {formData.title}
                                                </p>
                                            )}
                                            <p className="text-[var(--text-secondary)]">
                                                <strong>Review:</strong> {formData.comment.substring(0, 100)}
                                                {formData.comment.length > 100 && '...'}
                                            </p>
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Navigation Buttons */}
                        <div className="flex items-center justify-between mt-8 pt-6 border-t border-[var(--border-color)]">
                            <button
                                type="button"
                                onClick={handleBack}
                                disabled={currentStep === 1}
                                className="px-6 py-3 bg-[var(--bgColor)] hover:bg-[var(--bgColor)]/70 disabled:opacity-50 disabled:cursor-not-allowed text-[var(--text-secondary)] hover:text-[var(--textColor)] rounded-xl font-semibold transition-all"
                            >
                                Back
                            </button>

                            {currentStep < totalSteps ? (
                                <button
                                    type="button"
                                    onClick={handleNext}
                                    className="px-6 py-3 bg-[var(--mainColor)] text-black hover:brightness-110 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all"
                                >
                                    Next Step
                                </button>
                            ) : (
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="flex items-center gap-2 px-8 py-3 bg-[var(--mainColor)] text-black hover:brightness-110 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {submitting ? (
                                        <>
                                            <motion.div
                                                className="w-5 h-5 border-2 border-black border-t-transparent rounded-full"
                                                animate={{ rotate: 360 }}
                                                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                                            />
                                            Submitting...
                                        </>
                                    ) : (
                                        <>
                                            <Send size={18} />
                                            Submit Review
                                        </>
                                    )}
                                </button>
                            )}
                        </div>
                    </form>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
};

export default ReviewForm;