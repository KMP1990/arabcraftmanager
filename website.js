const express = require('express');
const multer = require('multer');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

module.exports = (client, botData) => {
    const app = express();
    const PORT = process.env.PORT || 3000;

    // ==================== إعدادات Express ====================
    app.use(cors());
    app.use(bodyParser.json({ limit: '100mb' }));
    app.use(bodyParser.urlencoded({ extended: true, limit: '100mb' }));
    
    // ==================== خدمة الملفات الثابتة ====================
    app.use(express.static(path.join(__dirname, 'public')));

    // ==================== إعداد multer المتطور ====================
    const storage = multer.diskStorage({
        destination: function (req, file, cb) {
            cb(null, botData.uploadsFolder);
        },
        filename: function (req, file, cb) {
            const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
            const ext = path.extname(file.originalname);
            cb(null, file.fieldname + '-' + uniqueSuffix + ext);
        }
    });

    const upload = multer({ 
        storage: storage,
        limits: { fileSize: 10 * 1024 * 1024 * 1024 },
        fileFilter: (req, file, cb) => {
            // نقبل كل الملفات
            cb(null, true);
        }
    });

    // ==================== دوال مساعدة ====================
    function getFileIcon(filename) {
        if (!filename) return 'fa-file';
        const ext = filename.split('.').pop().toLowerCase();
        const icons = {
            'jpg': 'fa-image', 'jpeg': 'fa-image', 'png': 'fa-image', 'gif': 'fa-image', 'webp': 'fa-image',
            'mp4': 'fa-video', 'mov': 'fa-video', 'avi': 'fa-video', 'mkv': 'fa-video',
            'mp3': 'fa-music', 'wav': 'fa-music', 'ogg': 'fa-music',
            'pdf': 'fa-file-pdf', 'txt': 'fa-file-alt', 
            'doc': 'fa-file-word', 'docx': 'fa-file-word',
            'xls': 'fa-file-excel', 'xlsx': 'fa-file-excel',
            'ppt': 'fa-file-powerpoint', 'pptx': 'fa-file-powerpoint',
            'zip': 'fa-file-archive', 'rar': 'fa-file-archive',
            'js': 'fa-file-code', 'html': 'fa-file-code', 'css': 'fa-file-code',
            'psd': 'fa-paint-brush', 'ai': 'fa-paint-brush'
        };
        return icons[ext] || 'fa-file';
    }

    function formatFileSize(bytes) {
        if (!bytes || bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    function timeAgo(timestamp) {
        if (!timestamp) return 'غير معروف';
        const seconds = Math.floor((Date.now() - timestamp) / 1000);
        if (seconds < 60) return 'منذ لحظات';
        if (seconds < 3600) return `منذ ${Math.floor(seconds / 60)} دقيقة`;
        if (seconds < 86400) return `منذ ${Math.floor(seconds / 3600)} ساعة`;
        if (seconds < 2592000) return `منذ ${Math.floor(seconds / 86400)} يوم`;
        if (seconds < 31536000) return `منذ ${Math.floor(seconds / 2592000)} شهر`;
        return `منذ ${Math.floor(seconds / 31536000)} سنة`;
    }

    // ==================== الصفحة الرئيسية ====================
    app.get('/', (req, res) => {
        const totalFiles = Array.from(botData.tempLinks.keys()).filter(k => k.startsWith('upload_')).length;
        const totalSize = Array.from(botData.tempLinks.values()).reduce((acc, file) => acc + (file.size || 0), 0);
        
        let todayUploads = 0;
        let todaySize = 0;
        const today = Date.now();
        botData.tempLinks.forEach((file, key) => {
            if (key.startsWith('upload_') && file.timestamp && (today - file.timestamp < 86400000)) {
                todayUploads++;
                todaySize += file.size || 0;
            }
        });

        const recentFiles = Array.from(botData.tempLinks.entries())
            .filter(([key, file]) => key.startsWith('upload_') && file.timestamp)
            .sort((a, b) => b[1].timestamp - a[1].timestamp)
            .slice(0, 10)
            .map(([key, file]) => ({
                id: key.replace('upload_', ''),
                filename: file.filename,
                size: file.size,
                timestamp: file.timestamp,
                url: file.url,
                icon: getFileIcon(file.filename),
                sizeFormatted: formatFileSize(file.size),
                timeAgo: timeAgo(file.timestamp)
            }));

        // نرسل الصفحة مع البيانات
        res.sendFile(path.join(__dirname, 'public', 'index.html'));
    });

    // ==================== API لجلب البيانات ====================
    app.get('/api/data', (req, res) => {
        const totalFiles = Array.from(botData.tempLinks.keys()).filter(k => k.startsWith('upload_')).length;
        const totalSize = Array.from(botData.tempLinks.values()).reduce((acc, file) => acc + (file.size || 0), 0);
        
        let todayUploads = 0;
        let todaySize = 0;
        const today = Date.now();
        botData.tempLinks.forEach((file, key) => {
            if (key.startsWith('upload_') && file.timestamp && (today - file.timestamp < 86400000)) {
                todayUploads++;
                todaySize += file.size || 0;
            }
        });

        const recentFiles = Array.from(botData.tempLinks.entries())
            .filter(([key, file]) => key.startsWith('upload_') && file.timestamp)
            .sort((a, b) => b[1].timestamp - a[1].timestamp)
            .slice(0, 10)
            .map(([key, file]) => ({
                id: key.replace('upload_', ''),
                filename: file.filename,
                size: file.size,
                timestamp: file.timestamp,
                url: file.url,
                icon: getFileIcon(file.filename),
                sizeFormatted: formatFileSize(file.size),
                timeAgo: timeAgo(file.timestamp)
            }));

        res.json({
            totalFiles,
            totalSize: formatFileSize(totalSize),
            todayUploads,
            todaySize: formatFileSize(todaySize),
            recentFiles,
            copyright: botData.COPYRIGHT
        });
    });

    // ==================== API للإحصائيات ====================
    app.get('/api/stats', (req, res) => {
        const totalFiles = Array.from(botData.tempLinks.keys()).filter(k => k.startsWith('upload_')).length;
        const totalSize = Array.from(botData.tempLinks.values()).reduce((acc, file) => acc + (file.size || 0), 0);
        
        let todayUploads = 0;
        let todaySize = 0;
        const today = Date.now();
        botData.tempLinks.forEach((file, key) => {
            if (key.startsWith('upload_') && file.timestamp && (today - file.timestamp < 86400000)) {
                todayUploads++;
                todaySize += file.size || 0;
            }
        });

        res.json({
            totalFiles,
            totalSize: formatFileSize(totalSize),
            todayUploads,
            todaySize: formatFileSize(todaySize)
        });
    });

    // ==================== صفحة عرض الملف ====================
    app.get('/view/:fileId', (req, res) => {
        const fileId = req.params.fileId;
        const data = botData.tempLinks.get(`upload_${fileId}`);
        
        if (!data || !data.path || !fs.existsSync(data.path)) {
            return res.status(404).sendFile(path.join(__dirname, 'public', 'error.html'));
        }
        
        data.views = (data.views || 0) + 1;
        botData.tempLinks.set(`upload_${fileId}`, data);
        
        const isImage = /\.(jpg|jpeg|png|gif|webp|bmp)$/i.test(data.filename);
        const isVideo = /\.(mp4|webm|mov|avi|mkv)$/i.test(data.filename);
        const isAudio = /\.(mp3|wav|ogg)$/i.test(data.filename);
        
        if (isImage) {
            res.writeHead(200, {
                'Content-Type': `image/${path.extname(data.filename).substring(1)}`,
                'Content-Length': fs.statSync(data.path).size
            });
            fs.createReadStream(data.path).pipe(res);
        } else {
            // نرسل صفحة عرض الملف مع البيانات
            res.sendFile(path.join(__dirname, 'public', 'file-view.html'));
        }
    });

    // ==================== API لبيانات الملف ====================
    app.get('/api/file/:fileId', (req, res) => {
        const fileId = req.params.fileId;
        const data = botData.tempLinks.get(`upload_${fileId}`);
        
        if (!data || !data.path || !fs.existsSync(data.path)) {
            return res.status(404).json({ error: 'الملف مش موجود' });
        }

        const isImage = /\.(jpg|jpeg|png|gif|webp|bmp)$/i.test(data.filename);
        const isVideo = /\.(mp4|webm|mov|avi|mkv)$/i.test(data.filename);
        const isAudio = /\.(mp3|wav|ogg)$/i.test(data.filename);

        res.json({
            id: fileId,
            filename: data.filename,
            size: data.size,
            sizeFormatted: formatFileSize(data.size),
            timestamp: data.timestamp,
            dateFormatted: new Date(data.timestamp).toLocaleString('ar-IQ'),
            expiryDate: new Date(data.timestamp + 2592000000).toLocaleString('ar-IQ'),
            views: data.views || 0,
            downloads: data.downloads || 0,
            url: data.url,
            downloadUrl: data.downloadUrl,
            isImage,
            isVideo,
            isAudio,
            icon: getFileIcon(data.filename)
        });
    });

    // ==================== رابط التحميل المباشر ====================
    app.get('/download/:fileId', (req, res) => {
        const fileId = req.params.fileId;
        const data = botData.tempLinks.get(`upload_${fileId}`);
        
        if (!data || !data.path || !fs.existsSync(data.path)) {
            return res.status(404).send('الملف مش موجود');
        }
        
        const stat = fs.statSync(data.path);
        data.downloads = (data.downloads || 0) + 1;
        botData.tempLinks.set(`upload_${fileId}`, data);
        
        res.writeHead(200, {
            'Content-Type': 'application/octet-stream',
            'Content-Length': stat.size,
            'Content-Disposition': `attachment; filename="${encodeURIComponent(data.filename)}"`
        });
        
        const readStream = fs.createReadStream(data.path);
        readStream.pipe(res);
    });

    // ==================== API رفع الملفات ====================
    app.post('/api/upload', upload.single('file'), async (req, res) => {
        if (!req.file) {
            return res.status(400).json({ error: 'ماكو ملف' });
        }
        
        const userId = req.body.userId || 'anonymous';
        
        const limitCheck = await botData.checkUserUploadLimit(userId, req.file.size);
        if (!limitCheck.allowed) {
            const resetTime = limitCheck.resetTime;
            return res.status(429).json({ 
                error: `خلصت حدك اليومي! يرجع يتجدد ${resetTime.toLocaleString('ar-IQ')}`
            });
        }
        
        const fileId = crypto.randomBytes(8).toString('hex');
        const fileUrl = `http://localhost:${PORT}/view/${fileId}`;
        const downloadUrl = `http://localhost:${PORT}/download/${fileId}`;
        
        const fileData = {
            url: fileUrl,
            downloadUrl: downloadUrl,
            filename: req.file.originalname,
            size: req.file.size,
            timestamp: Date.now(),
            path: req.file.path,
            downloads: 0,
            views: 0,
            userId: userId
        };
        
        botData.tempLinks.set(`upload_${fileId}`, fileData);
        botData.updateUserUploadLimit(userId, req.file.size);
        
        const remainingGB = ((10 * 1024 * 1024 * 1024) - (limitCheck.used + req.file.size)) / (1024 * 1024 * 1024);
        
        res.json({
            success: true,
            url: fileUrl,
            downloadUrl: downloadUrl,
            fileId: fileId,
            filename: req.file.originalname,
            size: req.file.size,
            sizeFormatted: formatFileSize(req.file.size),
            remainingToday: remainingGB.toFixed(2) + 'GB',
            icon: getFileIcon(req.file.originalname)
        });
    });

    // ==================== بدء تشغيل السيرفر ====================
    app.listen(PORT, () => {
        console.log('\n' + '='.repeat(60));
        console.log('🔥 **سيرفر الملفات الأسطوري شغال!**');
        console.log('='.repeat(60));
        console.log(`📁 **المنفذ:** ${PORT}`);
        console.log(`🌐 **الرابط:** http://localhost:${PORT}`);
        console.log(`🤖 **${botData.COPYRIGHT.botName}**`);
        console.log(`👑 **${botData.COPYRIGHT.developer}**`);
        console.log('='.repeat(60));
    });

    return app;
};