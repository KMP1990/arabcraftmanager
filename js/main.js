// ==================== المتغيرات العامة ====================
let botData = {
    copyright: {
        botName: '🤖 ArabCraft toll\'s Manager',
        developer: '👑 Developer By Pedro',
        year: '2026'
    }
};

// ==================== تحميل البيانات الأولية ====================
async function loadInitialData() {
    try {
        const response = await fetch('/api/data');
        const data = await response.json();
        botData = data;
        updateUI(data);
    } catch (error) {
        console.error('خطأ في تحميل البيانات:', error);
    }
}

// ==================== تحديث الواجهة ====================
function updateUI(data) {
    // تحديث الإحصائيات
    document.getElementById('totalFiles').textContent = data.totalFiles;
    document.getElementById('totalSize').textContent = data.totalSize;
    document.getElementById('todayUploads').textContent = data.todayUploads;
    document.getElementById('todaySize').textContent = data.todaySize;
    
    // تحديث معلومات البوت
    document.getElementById('botName').innerHTML = `
        🤖 ${data.copyright.botName}
        <span>سيرفر الملفات الأسطوري</span>
    `;
    document.getElementById('developer').innerHTML = `👑 <strong>${data.copyright.developer}</strong>`;
    document.getElementById('footerBotName').innerHTML = `<i class="fas fa-robot"></i> ${data.copyright.botName}`;
    document.getElementById('footerCopyright').innerHTML = `👑 <strong>${data.copyright.developer}</strong> • جميع الحقوق محفوظة © ${data.copyright.year}`;
    
    // عرض الملفات الحديثة
    displayRecentFiles(data.recentFiles);
}

// ==================== عرض الملفات الحديثة ====================
function displayRecentFiles(files) {
    const filesGrid = document.getElementById('filesGrid');
    
    if (!files || files.length === 0) {
        filesGrid.innerHTML = '<div class="no-files">ماكو ملفات مرفوعة بعد</div>';
        return;
    }
    
    filesGrid.innerHTML = files.map(file => `
        <div class="file-card">
            <div class="card-header">
                <div class="card-icon">
                    <i class="fas ${file.icon}"></i>
                </div>
                <div class="card-title">${truncateFilename(file.filename, 20)}</div>
            </div>
            <div class="card-details">
                <div><i class="fas fa-weight-hanging"></i> ${file.sizeFormatted}</div>
                <div><i class="fas fa-clock"></i> ${file.timeAgo}</div>
            </div>
            <div class="card-actions">
                <a href="/view/${file.id}" class="card-btn view-btn" target="_blank">
                    <i class="fas fa-eye"></i> عرض
                </a>
                <a href="/download/${file.id}" class="card-btn download-btn">
                    <i class="fas fa-download"></i> تحميل
                </a>
            </div>
        </div>
    `).join('');
}

// ==================== دوال مساعدة ====================
function truncateFilename(filename, maxLength = 30) {
    if (!filename) return 'ملف بدون اسم';
    if (filename.length <= maxLength) return filename;
    
    const lastDot = filename.lastIndexOf('.');
    if (lastDot === -1) {
        return filename.substring(0, maxLength - 3) + '...';
    }
    
    const name = filename.substring(0, lastDot);
    const ext = filename.substring(lastDot);
    
    if (name.length <= maxLength - ext.length - 3) {
        return name + ext;
    }
    
    const truncatedName = name.substring(0, maxLength - ext.length - 3);
    return truncatedName + '...' + ext;
}

function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// ==================== إنشاء الجسيمات المتحركة ====================
function createParticles() {
    const particlesContainer = document.getElementById('particles');
    for (let i = 0; i < 50; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.style.left = Math.random() * 100 + '%';
        particle.style.animationDelay = Math.random() * 8 + 's';
        particle.style.animationDuration = (5 + Math.random() * 5) + 's';
        particlesContainer.appendChild(particle);
    }
}

// ==================== نظام رفع الملفات ====================
const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const progressContainer = document.getElementById('progressContainer');
const progressFill = document.getElementById('progressFill');
const progressPercent = document.getElementById('progressPercent');
const progressSpeed = document.getElementById('progressSpeed');
const warning = document.getElementById('warning');
const uploadResult = document.getElementById('uploadResult');

let filesQueue = [];
let uploading = false;

uploadArea.addEventListener('click', () => fileInput.click());

uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('dragover');
});

uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('dragover');
});

uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
    const files = Array.from(e.dataTransfer.files);
    handleFiles(files);
});

fileInput.addEventListener('change', (e) => {
    const files = Array.from(e.target.files);
    handleFiles(files);
});

async function handleFiles(files) {
    warning.classList.remove('show');
    
    const maxSize = 10 * 1024 * 1024 * 1024;
    const validFiles = files.filter(file => file.size <= maxSize);
    
    if (validFiles.length !== files.length) {
        showWarning('بعض الملفات أكبر من 10GB وتم تخطيها');
    }
    
    if (validFiles.length === 0) {
        showWarning('ماكو ملفات صالحة للرفع');
        return;
    }
    
    filesQueue = validFiles;
    await uploadFiles();
}

async function uploadFiles() {
    if (uploading) return;
    uploading = true;
    
    progressContainer.style.display = 'block';
    uploadResult.classList.remove('show');
    
    let uploadedCount = 0;
    let totalSize = filesQueue.reduce((acc, file) => acc + file.size, 0);
    let uploadedSize = 0;
    let startTime = Date.now();
    
    for (const file of filesQueue) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('userId', 'web_' + Date.now());
        
        try {
            const xhr = new XMLHttpRequest();
            
            xhr.upload.addEventListener('progress', (e) => {
                if (e.lengthComputable) {
                    const fileProgress = (e.loaded / e.total) * 100;
                    const totalProgress = ((uploadedSize + e.loaded) / totalSize) * 100;
                    
                    progressFill.style.width = totalProgress + '%';
                    progressPercent.textContent = Math.round(totalProgress) + '%';
                    
                    const elapsed = (Date.now() - startTime) / 1000;
                    const speed = (uploadedSize + e.loaded) / elapsed;
                    progressSpeed.textContent = formatBytes(speed) + '/s';
                }
            });
            
            const response = await new Promise((resolve, reject) => {
                xhr.onload = () => {
                    if (xhr.status === 200) {
                        resolve(JSON.parse(xhr.responseText));
                    } else {
                        reject(new Error('فشل الرفع'));
                    }
                };
                xhr.onerror = () => reject(new Error('فشل الرفع'));
                xhr.open('POST', '/api/upload');
                xhr.send(formData);
            });
            
            uploadedCount++;
            uploadedSize += file.size;
            
            if (response.success) {
                showResult(response, uploadedCount === filesQueue.length);
            }
            
        } catch (error) {
            console.error('خطأ في الرفع:', error);
            showWarning('فشل رفع الملف: ' + file.name);
        }
    }
    
    uploading = false;
    
    setTimeout(() => {
        location.reload();
    }, 3000);
}

function showWarning(message) {
    warning.textContent = '⚠️ ' + message;
    warning.classList.add('show');
    setTimeout(() => warning.classList.remove('show'), 5000);
}

function showResult(data, isLast) {
    const fileExt = data.filename.split('.').pop().toUpperCase();
    
    let previewHtml = '';
    
    if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(fileExt.toLowerCase())) {
        previewHtml = `
            <div class="file-preview">
                <img src="${data.url}" style="max-width: 100px; max-height: 100px; border-radius: 10px;">
                <div class="file-info">
                    <div class="file-name">${data.filename}</div>
                    <div class="file-size">${data.sizeFormatted}</div>
                </div>
            </div>
        `;
    } else {
        previewHtml = `
            <div class="file-preview">
                <div class="file-icon"><i class="fas ${data.icon}"></i></div>
                <div class="file-info">
                    <div class="file-name">${data.filename}</div>
                    <div class="file-size">${data.sizeFormatted}</div>
                </div>
            </div>
        `;
    }
    
    const resultHtml = `
        <div class="success">✅ تم رفع الملف بنجاح!</div>
        ${previewHtml}
        <div class="result-links">
            <div class="link-box">
                <span class="link-label"><i class="fas fa-eye"></i> رابط المشاهدة:</span>
                <a href="${data.url}" class="link-url" target="_blank">${data.url}</a>
                <button class="copy-btn" onclick="copyToClipboard('${data.url}')">
                    <i class="fas fa-copy"></i> نسخ
                </button>
            </div>
            <div class="link-box">
                <span class="link-label"><i class="fas fa-download"></i> رابط التحميل:</span>
                <a href="${data.downloadUrl}" class="link-url" target="_blank">${data.downloadUrl}</a>
                <button class="copy-btn" onclick="copyToClipboard('${data.downloadUrl}')">
                    <i class="fas fa-copy"></i> نسخ
                </button>
            </div>
            <div class="link-box">
                <span class="link-label"><i class="fas fa-chart-line"></i> المتبقي اليوم:</span>
                <span class="link-url">${data.remainingToday}</span>
            </div>
        </div>
    `;
    
    if (isLast) {
        uploadResult.innerHTML = resultHtml;
        uploadResult.classList.add('show');
    }
}

window.copyToClipboard = function(text) {
    navigator.clipboard.writeText(text).then(() => {
        alert('✅ تم نسخ الرابط!');
    });
}

// ==================== تحديث الإحصائيات كل 30 ثانية ====================
setInterval(async () => {
    try {
        const response = await fetch('/api/stats');
        const data = await response.json();
        
        document.getElementById('totalFiles').textContent = data.totalFiles;
        document.getElementById('totalSize').textContent = data.totalSize;
        document.getElementById('todayUploads').textContent = data.todayUploads;
        document.getElementById('todaySize').textContent = data.todaySize;
    } catch (error) {
        console.error('خطأ في تحديث الإحصائيات:', error);
    }
}, 30000);

// ==================== بدء التشغيل ====================
createParticles();
loadInitialData();