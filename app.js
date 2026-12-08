/* ==========================================================================
   SIMUDIY AI-IoT Kits - Simple & Easy JavaScript (app.js)
   Sabhi simple functions me likha gaya hai taaki koi bhi easily samajh sake.
   ========================================================================== */

// 1. GLOBAL VARIABLES
let allData = null;               // data.json ka saara data
let selectedCategory = null;      // user ne jo category select ki (Arduino, ESP32, ya Raspberry Pi)
let currentExperiments = [];      // current category ke experiments ki list

// 2. PAGE LOAD HONE PAR DATA FETCH KARO
window.addEventListener('DOMContentLoaded', function () {
    loadData();
});

// data.json file load karne ka normal function
async function loadData() {
    try {
        let response = await fetch('data.json');
        allData = await response.json();
        showCategories(); // Data aate hi categories screen par dikhao
    } catch (error) {
        console.error("Data load hone me problem hui:", error);
        alert("JSON load nahi ho saka. Kripya VS Code me 'Live Server' se open karein.");
    }
}

// 3. HOME SCREEN: CATEGORIES DIKHANE KA FUNCTION
function showCategories() {
    // Views ko show/hide karo
    document.getElementById('home-view').style.display = 'block';
    document.getElementById('category-view').style.display = 'none';
    document.getElementById('detail-view').style.display = 'none';
    document.getElementById('top-nav').style.display = 'none';

    let grid = document.getElementById('category-grid');
    grid.innerHTML = '';

    // data.json ke har category ke liye card banao
    const categoryImages = {
        'arduino': 'assests/arduino.jpeg',
        'esp32': 'assests/esp32.jpeg',
        'raspberry pi': 'assests/raspberry pi.jpeg'
    };

    allData.categories.forEach(function (cat) {
        let platformKey = (cat.platform || '').toLowerCase();
        let catImg = cat.thumbnail || categoryImages[platformKey] || 'assests/logo.png';

        let card = document.createElement('div');
        card.className = 'experiment-card';
        card.innerHTML = `
            <div class="experiment-thumbnail-wrapper">
                <img src="${catImg}" alt="${cat.name}" class="experiment-thumbnail" onerror="this.onerror=null; this.src='assests/logo.png';">
            </div>
            <div class="experiment-content">
                <span class="card-badge">${cat.platform}</span>
                <h3>${cat.name}</h3>
                <p>${cat.description}</p>
                <button class="btn" onclick="openCategory('${cat.slug}')">View Experiments</button>
            </div>
        `;
        grid.appendChild(card);
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// 4. CATEGORY OPEN KARNE KA FUNCTION (Experiments List)
function openCategory(categorySlug) {
    // Selected category ko dhoondo
    selectedCategory = allData.categories.find(function (c) {
        return c.slug === categorySlug;
    });

    currentExperiments = selectedCategory.experiments;

    // View switch karo
    document.getElementById('home-view').style.display = 'none';
    document.getElementById('category-view').style.display = 'block';
    document.getElementById('detail-view').style.display = 'none';
    document.getElementById('top-nav').style.display = 'block';

    // Titles set karo
    document.getElementById('category-title').innerText = selectedCategory.name + " (" + selectedCategory.platform + ")";
    document.getElementById('category-desc').innerText = selectedCategory.description;
    document.getElementById('breadcrumb-title').innerText = selectedCategory.name;
    document.getElementById('search-input').value = '';

    // Cards display karo (Chahe 3 experiments hon ya 10, automatic loop karega)
    renderExperimentCards(currentExperiments);

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Helper: Experiment cards draw karne ka function
function renderExperimentCards(list) {
    let grid = document.getElementById('experiments-grid');
    grid.innerHTML = '';

    if (list.length === 0) {
        grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: #64748b; padding: 30px;">Koi experiment nahi mila.</p>';
        return;
    }

    list.forEach(function (exp) {
        // Agar experiment ka data available hai (Exp 1 ya jisme aim ho)
        let isAvailable = (exp.id === 1) || (exp.aim !== undefined);

        let card = document.createElement('div');
        card.className = 'experiment-card';
        card.innerHTML = `
            <div class="experiment-thumbnail-wrapper">
                <img src="assests/logo.png" alt="${exp.title}" class="experiment-thumbnail">
            </div>
            <div class="experiment-content">
                <span class="card-badge" style="${isAvailable ? 'background:#dcfce7; color:#166534; border-color:#bbf7d0;' : ''}">
                    ${exp.experimentNumber || ('Exp No. ' + exp.id)} • ${isAvailable ? 'Lab Manual Available' : 'Coming Soon'}
                </span>
                <h3>${exp.title}</h3>
                <p>${exp.description || ''}</p>
                <button class="btn ${isAvailable ? '' : 'btn-secondary'}" onclick="openExperiment(${exp.id})">
                    ${isAvailable ? 'Open Experiment' : 'View Status'}
                </button>
            </div>
        `;
        grid.appendChild(card);
    });
}

// 5. LIVE SEARCH FUNCTION
function searchExperiments() {
    let searchText = document.getElementById('search-input').value.toLowerCase().trim();

    let filtered = currentExperiments.filter(function (exp) {
        let titleMatch = exp.title && exp.title.toLowerCase().includes(searchText);
        let numMatch = exp.experimentNumber && exp.experimentNumber.toLowerCase().includes(searchText);
        return titleMatch || numMatch;
    });

    renderExperimentCards(filtered);
}

// 6. SINGLE EXPERIMENT DETAIL OPEN KARNE KA FUNCTION
async function openExperiment(expId) {
    let expSummary = selectedCategory.experiments.find(function (e) {
        return e.id === expId;
    });

    // Detail JSON file identify karo
    let fileName = '';
    if (selectedCategory.slug === 'arduino') {
        fileName = 'ArduinoData.json';
    } else if (selectedCategory.slug === 'esp32-cam') {
        fileName = 'Esp32Data.json';
    } else if (selectedCategory.slug === 'raspberry-pi') {
        fileName = 'raspberryData.json';
    }

    let detailData = null;

    // File se data fetch karo
    if (fileName) {
        try {
            let res = await fetch(fileName);
            if (res.ok) {
                let data = await res.json();
                // Agar file ke andar array [...] hai ya single object {...}
                if (Array.isArray(data)) {
                    detailData = data.find(item => item.id === expId);
                } else if (data.id === expId || expId === 1) {
                    detailData = data;
                }
            }
        } catch (e) {
            console.log("Detail file load nahi hui:", e);
        }
    }

    // Agar data.json ke andar hi 'aim' likha hai
    if (!detailData && expSummary && expSummary.aim) {
        detailData = expSummary;
    }

    // View switch karo
    document.getElementById('home-view').style.display = 'none';
    document.getElementById('category-view').style.display = 'none';
    document.getElementById('detail-view').style.display = 'block';

    let container = document.getElementById('detail-container');

    // Agar data mil gaya toh pura lab manual dikhao
    if (detailData) {
        container.innerHTML = generateLabHtml(detailData, selectedCategory);
    } else {
        // Agar data abhi JSON me nahi hai toh Coming Soon status dikhao
        container.innerHTML = `
            <div class="detail-hero">
                <span class="meta-badge">${expSummary.experimentNumber} • ${selectedCategory.platform}</span>
                <h1>${expSummary.title}</h1>
                <p class="aim-text">${expSummary.description || ''}</p>
            </div>
            <div class="detail-card" style="text-align: center; padding: 45px 20px;">
                <div style="font-size: 45px; margin-bottom: 15px;">⏳</div>
                <h2 style="justify-content: center; border: none; font-size: 22px; color: #1e3a8a;">Lab Manual Coming Soon</h2>
                <p style="color: #64748b; margin: 15px auto 25px; max-width: 500px;">
                    Ish experiment ka detailed manual, circuit diagram aur source code JSON file me aana baaki hai.
                </p>
                <button class="btn" onclick="openCategory('${selectedCategory.slug}')">← Back to Experiments</button>
            </div>
        `;
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// 7. LAB MANUAL KA HTML GENERATE KARNE KA FUNCTION
function generateLabHtml(data, category) {
    // Components HTML list
    let componentsHtml = '';
    if (data.components && data.components.length > 0) {
        componentsHtml = data.components.map(function (c) {
            return `
                <div class="component-card">
                    <img src="assests/logo.png" alt="${c.name}" class="component-img">
                    <div class="component-info">
                        <h4>${c.name}</h4>
                        <span class="component-qty">Quantity: ${c.quantity || '1'}</span>
                        <p class="component-desc">${c.description || ''}</p>
                    </div>
                </div>
            `;
        }).join('');
    }

    // Pin Connections Table HTML
    let tableHtml = '';
    if (data.connections && data.connections.tables) {
        tableHtml = data.connections.tables.map(function (table) {
            let headers = Object.keys(table[0] || {}).map(h => `<th>${h}</th>`).join('');
            let rows = table.map(function (row) {
                let cells = Object.values(row).map(v => `<td>${v}</td>`).join('');
                return `<tr>${cells}</tr>`;
            }).join('');
            return `
                <div class="table-wrapper">
                    <table class="conn-table">
                        <thead><tr>${headers}</tr></thead>
                        <tbody>${rows}</tbody>
                    </table>
                </div>
            `;
        }).join('');
    }

    // Flowchart Steps HTML
    let flowchartHtml = '';
    if (data.working && data.working.flowchart) {
        flowchartHtml = data.working.flowchart.map(function (step, index) {
            return `
                <li class="flowchart-step">
                    <span class="step-num">${index + 1}</span>
                    <span>${step}</span>
                </li>
            `;
        }).join('');
    }

    // Procedure List HTML
    let procedureHtml = '';
    if (data.procedure && data.procedure.length > 0) {
        procedureHtml = data.procedure.map(function (step) {
            return `<li>${step}</li>`;
        }).join('');
    }

    // Learnings List HTML
    let learnHtml = '';
    if (data.learn && data.learn.length > 0) {
        learnHtml = data.learn.map(function (item) {
            return `<li>${item}</li>`;
        }).join('');
    }

    // Complete HTML structure
    return `
        <div class="detail-hero">
            <span class="meta-badge">${data.experimentNumber || 'Exp'} • ${category.platform}</span>
            <h1>${data.title}</h1>
            <p class="aim-text"><strong>Aim:</strong> ${data.aim || ''}</p>
        </div>

        <div class="detail-card">
            <h2>📖 About the Experiment</h2>
            <p>${data.about || ''}</p>
        </div>

        ${componentsHtml ? `
            <div class="detail-card">
                <h2>⚙️ Components Required</h2>
                <div class="components-grid">${componentsHtml}</div>
            </div>
        ` : ''}

        <div class="detail-card">
            <h2>🔌 Circuit Diagram</h2>
            <div class="circuit-box">
                <img src="assests/logo.png" alt="Circuit Diagram" class="circuit-img">
                <p class="circuit-caption">${(data.circuit && data.circuit.description) || 'Circuit Schematic Diagram'}</p>
            </div>
        </div>

        ${tableHtml ? `
            <div class="detail-card">
                <h2>⚡ Pin Connections & Wiring</h2>
                <p>${data.connections.summary || ''}</p>
                ${tableHtml}
            </div>
        ` : ''}

        ${flowchartHtml ? `
            <div class="detail-card">
                <h2>🔄 Working Principle & Flowchart</h2>
                <p>${(data.working && data.working.description) || ''}</p>
                <ul class="flowchart-list">${flowchartHtml}</ul>
            </div>
        ` : ''}

        ${procedureHtml ? `
            <div class="detail-card">
                <h2>📝 Step-by-Step Procedure</h2>
                <ol class="procedure-list">${procedureHtml}</ol>
            </div>
        ` : ''}

        ${data.code ? `
            <div class="detail-card">
                <h2>💻 Source Code</h2>
                <div class="code-container">
                    <div class="code-header">
                        <span class="code-filename">${data.code.filename || 'code'}</span>
                        <button class="copy-btn" onclick="copyCode(this)">📋 Copy Code</button>
                    </div>
                    <pre class="code-block"><code id="code-snippet">${escapeText(data.code.sourceCode || '')}</code></pre>
                </div>
            </div>
        ` : ''}

        ${data.result ? `
            <div class="detail-card">
                <h2>📊 Expected Results</h2>
                <div class="result-box"><strong>Result:</strong> ${data.result}</div>
            </div>
        ` : ''}

        ${learnHtml ? `
            <div class="detail-card">
                <h2>🎯 Key Learning Outcomes</h2>
                <ul class="learnings-list">${learnHtml}</ul>
            </div>
        ` : ''}

        <div style="text-align: center; margin: 25px 0;">
            <button class="btn" onclick="openCategory('${category.slug}')">← Back to ${category.name}</button>
        </div>
    `;
}

// 8. BACK BUTTON KA FUNCTION
function goBack() {
    let detailView = document.getElementById('detail-view');
    if (detailView.style.display === 'block') {
        openCategory(selectedCategory.slug);
    } else {
        showCategories();
    }
}

// 9. COPY CODE BUTTON KA FUNCTION
function copyCode(btn) {
    let codeText = document.getElementById('code-snippet').innerText;
    navigator.clipboard.writeText(codeText).then(function () {
        btn.innerText = "✅ Copied!";
        btn.style.background = "#16a34a";
        setTimeout(function () {
            btn.innerText = "📋 Copy Code";
            btn.style.background = "#2563eb";
        }, 2000);
    });
}

// 10. TEXT ESCAPE HELPER (Code tags ke liye)
function escapeText(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
