
/* =====================================================
   YUYAYMOTOR - JAVASCRIPT
   AUTOMOTIVE PREMIUM VERSION 2.0
   ===================================================== */


/* =====================================================
   1. CONFIGURACIÓN Y VARIABLES
   ===================================================== */

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

const DB_KEY = "yuyaymotor_database_v2";
const SESSION_KEY = "yuyaymotor_session_v2";

let db = JSON.parse(localStorage.getItem(DB_KEY)) || {
    users: [],
    vehicles: [],
    documents: [],
    maintenance: [],
    parts: [],
    taxes: [],
    history: []
};

let currentUser = null;
let currentPage = "dashboard";
let pendingCapture = null;
let selectedVehicle = null;


/* =====================================================
   2. ALMACENAMIENTO
   ===================================================== */

function saveDB() {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
}

function uid() {
    return Date.now().toString(36) +
        Math.random().toString(36).slice(2, 8);
}

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function money(value) {
    return "S/ " + Number(value || 0).toFixed(2);
}

function today() {
    return new Date().toISOString().split("T")[0];
}

function getUserData(collection) {
    return db[collection].filter(
        item => item.userId === currentUser.id
    );
}

function getVehicle(id) {
    return db.vehicles.find(v =>
        v.id === id && v.userId === currentUser.id
    );
}

function vehicleName(id) {
    const v = getVehicle(id);
    return v ? `${v.brand} ${v.model}` : "Vehículo eliminado";
}

function addHistory(action, description, vehicleId = "") {
    db.history.unshift({
        id: uid(),
        userId: currentUser.id,
        vehicleId,
        action,
        description,
        date: new Date().toISOString()
    });

    saveDB();
}


/* =====================================================
   3. NOTIFICACIONES
   ===================================================== */

function toast(message) {
    const element = $("#toast");

    if (!element) return;

    element.textContent = message;
    element.classList.add("show");

    clearTimeout(window.toastTimer);

    window.toastTimer = setTimeout(() => {
        element.classList.remove("show");
    }, 3000);
}


/* =====================================================
   4. INICIO DE SESIÓN
   ===================================================== */

function showAuth(type = "login") {
    $$(".tab").forEach(tab => {
        tab.classList.toggle(
            "active",
            tab.dataset.auth === type
        );
    });

    $("#loginForm").classList.toggle(
        "hidden", type !== "login"
    );

    $("#registerForm").classList.toggle(
        "hidden", type !== "register"
    );
}

$$("[data-auth]").forEach(button => {
    button.addEventListener("click", () => {
        showAuth(button.dataset.auth);
    });
});


/* REGISTRO */

$("#registerForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const name = $("#registerName").value.trim();
    const email = $("#registerEmail").value.trim().toLowerCase();
    const password = $("#registerPassword").value;

    if (db.users.some(u => u.email === email)) {
        toast("Este correo ya está registrado.");
        return;
    }

    const user = {
        id: uid(),
        name,
        email,
        password
    };

    db.users.push(user);

    saveDB();

    toast("Cuenta creada correctamente.");

    this.reset();

    showAuth("login");

    $("#loginEmail").value = email;
});


/* INGRESO */

$("#loginForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const email = $("#loginEmail").value.trim().toLowerCase();
    const password = $("#loginPassword").value;

    const user = db.users.find(u =>
        u.email === email && u.password === password
    );

    if (!user) {
        toast("Correo o contraseña incorrectos.");
        return;
    }

    login(user);
});


function login(user) {
    currentUser = user;

    sessionStorage.setItem(
        SESSION_KEY,
        JSON.stringify({ id: user.id })
    );

    $("#authView").classList.add("hidden");
    $("#mainView").classList.remove("hidden");

    $("#userName").textContent = user.name;

    $("#userAvatar").textContent =
        user.name.charAt(0).toUpperCase();

    currentPage = "dashboard";

    navigate("dashboard");

    toast("Bienvenido a YUYAYMOTOR.");
}


/* CERRAR SESIÓN */

$("#logoutBtn").addEventListener("click", () => {
    sessionStorage.removeItem(SESSION_KEY);

    currentUser = null;

    $("#mainView").classList.add("hidden");
    $("#authView").classList.remove("hidden");

    $("#loginForm").reset();

    showAuth("login");
});


/* RESTAURAR SESIÓN */

function restoreSession() {
    const session = JSON.parse(
        sessionStorage.getItem(SESSION_KEY) || "null"
    );

    if (!session) return;

    const user = db.users.find(u => u.id === session.id);

    if (user) {
        login(user);
    }
}


/* =====================================================
   5. NAVEGACIÓN
   ===================================================== */

const pageNames = {
    dashboard: "PANEL PRINCIPAL",
    vehicles: "MIS VEHÍCULOS",
    documents: "DOCUMENTOS",
    maintenance: "MANTENIMIENTOS",
    parts: "REPUESTOS",
    tax: "IMPUESTO VEHICULAR",
    history: "HISTORIAL",
    passport: "PASAPORTE DIGITAL"
};

function navigate(page) {
    if (!pageNames[page]) return;

    currentPage = page;

    $$(".nav-link").forEach(link => {
        link.classList.toggle(
            "active",
            link.dataset.page === page
        );
    });

    $("#crumb").textContent = pageNames[page];

    $("#pageTitle").textContent =
        page === "dashboard"
            ? `¡Hola, ${currentUser.name.split(" ")[0]}!`
            : pageNames[page];

    $("#sidebar")?.classList.remove("open");

    renderPage();
}

$$("[data-page]").forEach(button => {
    button.addEventListener("click", () => {
        navigate(button.dataset.page);
    });
});


/* MENÚ MÓVIL */

$("#mobileMenu").addEventListener("click", () => {
    $(".sidebar").classList.toggle("open");
});


/* =====================================================
   6. GENERADOR DE FORMULARIOS
   ===================================================== */

function field(label, name, type = "text", options = {}) {
    const required = options.required === false ? "" : "required";
    const placeholder = options.placeholder || "";
    const value = options.value || "";

    if (type === "select") {
        return `
        <label class="field">
            ${label}
            <select name="${name}" ${required}>
                <option value="">Seleccionar...</option>
                ${options.options.map(option =>
                    `<option value="${escapeHTML(option.value)}">
                        ${escapeHTML(option.label)}
                    </option>`
                ).join("")}
            </select>
        </label>`;
    }

    return `
    <label class="field">
        ${label}
        <input
            name="${name}"
            type="${type}"
            placeholder="${placeholder}"
            value="${escapeHTML(value)}"
            ${required}
        >
    </label>`;
}

function vehicleSelect() {
    const vehicles = getUserData("vehicles");

    return field(
        "Vehículo",
        "vehicleId",
        "select",
        {
            options: vehicles.map(v => ({
                value: v.id,
                label: `${v.brand} ${v.model} - ${v.plate}`
            }))
        }
    );
}

function formPanel(title, fields, button = "Guardar registro") {
    return `
    <div class="panel form-panel">

        <div class="section-head">
            <h3>${title}</h3>
        </div>

        <form class="data-form">

            <div class="form-grid">
                ${fields}
            </div>

            <div class="form-actions">
                <button class="btn primary" type="submit">
                    ${button} →
                </button>

                <button class="btn-outline"
                        type="reset">
                    Limpiar
                </button>
            </div>

        </form>

    </div>`;
}

function sectionHead(title, button = "") {
    return `
    <div class="section-head">
        <h3>${title}</h3>
        ${button}
    </div>`;
}

function emptyMessage(message) {
    return `
    <div class="empty">
        <b>◇</b>
        ${message}
    </div>`;
}


/* =====================================================
   7. PANEL PRINCIPAL
   ===================================================== */

function renderDashboard() {

    const vehicles = getUserData("vehicles");
    const documents = getUserData("documents");
    const maintenance = getUserData("maintenance");
    const parts = getUserData("parts");

    const pending = documents.filter(d =>
        daysUntil(d.expiry) <= 30
    ).length;

    const total = vehicles.length;

    const recent = getUserData("history").slice(0, 5);

    const mainVehicle = vehicles[0];

    return `

    <div class="welcome">

        <div>
            <h3>Tu centro de control vehicular</h3>
            <p>Administra tus vehículos desde una sola plataforma.</p>
        </div>

        <button class="btn primary"
                data-action="new-vehicle">
            + Agregar vehículo
        </button>

    </div>


    <div class="stats">

        <div class="stat">
            <span class="stat-icon">🚘</span>
            <small>Vehículos registrados</small>
            <strong>${total}</strong>
            <span>Mi garaje</span>
        </div>

        <div class="stat">
            <span class="stat-icon">📄</span>
            <small>Documentos</small>
            <strong>${documents.length}</strong>
            <span>Documentos registrados</span>
        </div>

        <div class="stat">
            <span class="stat-icon">🔔</span>
            <small>Alertas próximas</small>
            <strong>${pending}</strong>
            <span>Vencimientos en 30 días</span>
        </div>

        <div class="stat">
            <span class="stat-icon">⚙️</span>
            <small>Mantenimientos</small>
            <strong>${maintenance.length}</strong>
            <span>Servicios registrados</span>
        </div>

    </div>


    <div class="grid-two">

        <div class="panel">

            ${sectionHead("Mi vehículo principal")}

            ${mainVehicle ? `

                <div class="vehicle-card">

                    <div class="vehicle-visual">
                        🚘
                    </div>

                    <div class="vehicle-info">

                        <strong>
                            ${escapeHTML(mainVehicle.brand)}
                            ${escapeHTML(mainVehicle.model)}
                        </strong>

                        <p>
                            Año ${escapeHTML(mainVehicle.year)}
                        </p>

                        <span class="plate">
                            ${escapeHTML(mainVehicle.plate)}
                        </span>

                    </div>

                    <span class="status good">
                        Registrado
                    </span>

                </div>

                <button class="btn-outline"
                        data-page="vehicles">
                    Ver mis vehículos →
                </button>

            ` : emptyMessage("Aún no tienes vehículos registrados.")}

        </div>


        <div class="panel">

            ${sectionHead("Alertas inteligentes")}

            ${documents
                .filter(d => daysUntil(d.expiry) <= 30)
                .slice(0, 5)
                .map(d => `

                <div class="list-row">

                    <div>
                        <strong>${escapeHTML(d.type)}</strong>
                        <small>${escapeHTML(d.expiry)}</small>
                    </div>

                    <span class="status ${daysUntil(d.expiry) < 0 ? "danger" : "warning"}">
                        ${daysUntil(d.expiry) < 0 ? "Vencido" : "Próximo"}
                    </span>

                </div>

                `).join("") ||

                emptyMessage("No tienes documentos próximos a vencer.")
            }

        </div>

    </div>


    <div class="panel" style="margin-top:20px;">

        ${sectionHead("Accesos rápidos")}

        <div class="feature-grid">

            ${feature("📄","Documentos","Gestiona tus documentos.","documents")}

            ${feature("⚙️","Mantenimiento","Registra tus servicios.","maintenance")}

            ${feature("🔩","Repuestos","Controla tus repuestos.","parts")}

            ${feature("💰","Impuestos","Controla tus pagos.","tax")}

            ${feature("◷","Historial","Consulta tus actividades.","history")}

            ${feature("▦","Pasaporte QR","Visualiza tu pasaporte digital.","passport")}

        </div>

    </div>


    <div class="panel" style="margin-top:20px;">

        ${sectionHead("Actividad reciente")}

        ${recent.map(item => `

            <div class="list-row">
                <div>
                    <strong>${escapeHTML(item.action)}</strong>
                    <small>${escapeHTML(item.description)}</small>
                </div>
                <small>${new Date(item.date).toLocaleDateString("es-PE")}</small>
            </div>

        `).join("") || emptyMessage("Aquí aparecerán tus actividades.")}

    </div>

    `;
}

function feature(icon, title, description, page) {
    return `
    <div class="feature-card" data-page="${page}">

        <span class="ficon">${icon}</span>

        <h4>${title}</h4>

        <p>${description}</p>

    </div>`;
}


/* =====================================================
   8. VEHÍCULOS
   ===================================================== */

function renderVehicles() {

    const vehicles = getUserData("vehicles");

    const fields = `
        ${field("Marca","brand","text",{placeholder:"Toyota"})}
        ${field("Modelo","model","text",{placeholder:"Hilux"})}
        ${field("Placa","plate","text",{placeholder:"ABC-123"})}
        ${field("Año","year","number",{placeholder:"2022"})}
        ${field("Kilometraje","km","number",{placeholder:"50000"})}
        ${field("Tipo de combustible","fuel","select",{
            options:[
                {value:"Gasolina",label:"Gasolina"},
                {value:"Diésel",label:"Diésel"},
                {value:"GLP",label:"GLP"},
                {value:"GNV",label:"GNV"},
                {value:"Eléctrico",label:"Eléctrico"},
                {value:"Híbrido",label:"Híbrido"}
            ]
        })}
        ${field("Fotografía del vehículo","photo","text",{
            required:false,
            placeholder:"Usa el botón de cámara inferior"
        })}
    `;

    return `

    <div class="welcome">
        <div>
            <h3>Mi garaje</h3>
            <p>Administra la información de tus vehículos.</p>
        </div>
    </div>

    ${formPanel("Registrar nuevo vehículo",fields)}

    <div class="panel">

        ${sectionHead("Vehículos registrados")}

        ${vehicles.map(v => `

            <div class="vehicle-card">

                <div class="vehicle-visual">
                    ${v.photo
                        ? `<img src="${v.photo}" alt="Vehículo" style="width:100%;height:100%;object-fit:cover;border-radius:13px;">`
                        : "🚘"}
                </div>

                <div class="vehicle-info">

                    <strong>
                        ${escapeHTML(v.brand)}
                        ${escapeHTML(v.model)}
                    </strong>

                    <p>
                        Año ${escapeHTML(v.year)}
                        · ${escapeHTML(v.km)} km
                    </p>

                    <span class="plate">
                        ${escapeHTML(v.plate)}
                    </span>

                </div>

                <button class="table-action"
                        data-delete="vehicles"
                        data-id="${v.id}">
                    Eliminar
                </button>

            </div>

        `).join("") || emptyMessage("Registra tu primer vehículo.")}

    </div>

    `;
}


/* =====================================================
   9. DOCUMENTOS
   ===================================================== */

function renderDocuments() {
    const documents = getUserData("documents");

    const categories = [
        {
            type: "SOAT",
            icon: "🛡️",
            description: "Seguro Obligatorio de Accidentes de Tránsito",
            fields: ["number", "issuer", "issue", "expiry"]
        },
        {
            type: "Revisión técnica",
            icon: "🔧",
            description: "Certificado de inspección técnica vehicular",
            fields: ["number", "issuer", "issue", "expiry"]
        },
        {
            type: "Impuesto vehicular",
            icon: "💰",
            description: "Registro de pago y periodo tributario",
            fields: ["number", "issuer", "issue", "expiry", "amount", "taxYear"]
        }
    ];

    return `
    <div class="welcome">
        <div>
            <h3>Gestión documentaria</h3>
            <p>Fotografía tus documentos para registrar y organizar su información.</p>
        </div>
    </div>

    <div class="document-cards">
        ${categories.map((category, index) => `
            <div class="document-card">
                <div class="document-icon">${category.icon}</div>

                <h3>${category.type}</h3>
                <p>${category.description}</p>

                <button type="button"
                    class="btn primary"
                    data-document-camera="${index}">
                    📷 Tomar foto
                </button>

                <button type="button"
                    class="btn-outline"
                    data-document-upload="${index}">
                    Subir fotografía
                </button>
            </div>
        `).join("")}
    </div>

    <div id="documentCaptureForm"></div>

    <div class="panel">
        ${sectionHead("Documentos registrados")}

        <div class="table-wrap">
            <table>
                <thead>
                    <tr>
                        <th>Documento</th>
                        <th>Vehículo</th>
                        <th>Vencimiento</th>
                        <th>Estado</th>
                        <th>PDF</th>
                        <th>Acción</th>
                    </tr>
                </thead>

                <tbody>
                    ${documents.map(d => `
                        <tr>
                            <td>${escapeHTML(d.type)}</td>
                            <td>${escapeHTML(vehicleName(d.vehicleId))}</td>
                            <td>${escapeHTML(d.expiry || d.taxYear || "-")}</td>
                            <td>${d.expiry ? statusHTML(d.expiry) : "Registrado"}</td>
                            <td>
                                <button class="table-action" data-pdf="${d.id}">
                                    PDF
                                </button>
                            </td>
                            <td>
                                <button class="table-action"
                                    data-delete="documents"
                                    data-id="${d.id}">
                                    Eliminar
                                </button>
                            </td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>

        ${documents.length ? "" : emptyMessage("Todavía no tienes documentos registrados.")}
    </div>`;
}


/* =====================================================
   10. MANTENIMIENTOS
   ===================================================== */

function renderMaintenance() {

    const records = getUserData("maintenance");

    const fields = `
        ${vehicleSelect()}

        ${field("Tipo de servicio","type","select",{
            options:[
                {value:"Cambio de aceite",label:"Cambio de aceite"},
                {value:"Frenos",label:"Sistema de frenos"},
                {value:"Filtros",label:"Cambio de filtros"},
                {value:"Suspensión",label:"Suspensión"},
                {value:"Motor",label:"Motor"},
                {value:"Transmisión",label:"Transmisión"},
                {value:"Otro",label:"Otro"}
            ]
        })}

        ${field("Fecha del servicio","date","date")}

        ${field("Kilometraje","km","number",{placeholder:"Kilometraje actual"})}

        ${field("Costo (S/)","cost","number",{placeholder:"0.00"})}

        ${field("Próximo mantenimiento","nextDate","date",{required:false})}

        ${field("Taller o proveedor","provider","text",{placeholder:"Nombre del taller",required:false})}
    `;

    return `

    <div class="welcome">
        <div>
            <h3>Control de mantenimiento</h3>
            <p>Registra los servicios y consulta el historial de tu vehículo.</p>
        </div>
    </div>

    ${formPanel("Registrar mantenimiento",fields)}

    <div class="panel">

        ${sectionHead("Historial de servicios")}

        <div class="table-wrap">

            <table>

                <thead>
                    <tr>
                        <th>Vehículo</th>
                        <th>Servicio</th>
                        <th>Fecha</th>
                        <th>Kilometraje</th>
                        <th>Costo</th>
                    </tr>
                </thead>

                <tbody>

                    ${records.map(r => `

                        <tr>
                            <td>${escapeHTML(vehicleName(r.vehicleId))}</td>
                            <td>${escapeHTML(r.type)}</td>
                            <td>${escapeHTML(r.date)}</td>
                            <td>${escapeHTML(r.km)} km</td>
                            <td>${money(r.cost)}</td>
                        </tr>

                    `).join("")}

                </tbody>

            </table>

        </div>

        ${records.length ? "" : emptyMessage("No hay mantenimientos registrados.")}

    </div>

    `;
}


/* =====================================================
   11. REPUESTOS
   ===================================================== */

function renderParts() {
    const records = getUserData("parts");

    const fields = `
        ${vehicleSelect()}

        ${field("Nombre del repuesto","name","text",{placeholder:"Filtro de aceite"})}

        <div class="camera-tools">
            <button type="button" class="btn-outline" data-camera="part">
                📷 Fotografiar repuesto
            </button>
            <small id="partPhotoStatus">La fotografía ayudará a identificar la marca.</small>
        </div>

        ${field("Marca del repuesto","brand","text",{placeholder:"Marca reconocida o ingreso manual"})}

        <input type="hidden" name="photo" value="">

        ${field("Fecha de adquisición","date","date")}
        ${field("Costo (S/)","cost","number",{placeholder:"0.00"})}
        ${field("Kilometraje de instalación","km","number",{placeholder:"Kilometraje"})}
        ${field("Observaciones","notes","text",{required:false,placeholder:"Información adicional"})}
    `;

    return `
    <div class="welcome">
        <div>
            <h3>Gestión de repuestos</h3>
            <p>Registra las piezas utilizadas y reconoce su marca mediante una fotografía.</p>
        </div>
    </div>

    ${formPanel("Registrar repuesto",fields)}

    <div class="panel">
        ${sectionHead("Repuestos registrados")}

        <div class="table-wrap">
            <table>
                <thead>
                    <tr>
                        <th>Imagen</th>
                        <th>Repuesto</th>
                        <th>Marca</th>
                        <th>Vehículo</th>
                        <th>Fecha</th>
                        <th>Costo</th>
                    </tr>
                </thead>
                <tbody>
                    ${records.map(r => `
                        <tr>
                            <td>${r.photo
                                ? `<img src="${r.photo}" alt="Repuesto" width="48" height="48" style="object-fit:cover;border-radius:8px;">`
                                : "—"}
                            </td>
                            <td>${escapeHTML(r.name)}</td>
                            <td>${escapeHTML(r.brand)}</td>
                            <td>${escapeHTML(vehicleName(r.vehicleId))}</td>
                            <td>${escapeHTML(r.date)}</td>
                            <td>${money(r.cost)}</td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>

        ${records.length ? "" : emptyMessage("Todavía no hay repuestos registrados.")}
    </div>`;
}


/* =====================================================
   12. IMPUESTO VEHICULAR
   ===================================================== */

function renderTax() {

    const records = getUserData("taxes");

    const fields = `
        ${vehicleSelect()}

        ${field("Tipo de impuesto","type","select",{
            options:[
                {value:"Impuesto vehicular",label:"Impuesto vehicular"},
                {value:"Otro",label:"Otro"}
            ]
        })}

        ${field("Año tributario","year","number",{placeholder:"2026"})}

        ${field("Fecha de pago","date","date")}

        ${field("Monto pagado (S/)","amount","number",{placeholder:"0.00"})}

        ${field("Entidad recaudadora","entity","text",{placeholder:"Entidad",required:false})}

        ${field("Código de constancia","receipt","text",{placeholder:"Número de operación",required:false})}
    `;

    return `

    <div class="welcome">
        <div>
            <h3>Control tributario</h3>
            <p>Organiza tus pagos y constancias vehiculares.</p>
        </div>
    </div>

    ${formPanel("Registrar pago de impuesto",fields)}

    <div class="panel">

        ${sectionHead("Pagos registrados")}

        ${records.map(r => `

            <div class="list-row">

                <div>
                    <strong>${escapeHTML(r.type)}</strong>
                    <small>
                        ${escapeHTML(vehicleName(r.vehicleId))}
                        · Año ${escapeHTML(r.year)}
                    </small>
                </div>

                <strong>${money(r.amount)}</strong>

            </div>

        `).join("") || emptyMessage("No hay pagos registrados.")}

    </div>

    `;
}


/* =====================================================
   13. HISTORIAL
   ===================================================== */

function renderHistory() {

    const records = getUserData("history");

    return `

    <div class="welcome">
        <div>
            <h3>Historial de actividades</h3>
            <p>Consulta las acciones realizadas en YUYAYMOTOR.</p>
        </div>
    </div>

    <div class="panel">

        ${sectionHead("Actividad registrada")}

        ${records.map(r => `

            <div class="list-row">

                <div>
                    <strong>${escapeHTML(r.action)}</strong>

                    <small>${escapeHTML(r.description)}</small>
                </div>

                <small>
                    ${new Date(r.date).toLocaleString("es-PE")}
                </small>

            </div>

        `).join("") || emptyMessage("Tu historial aparecerá aquí.")}

    </div>

    `;
}


/* =====================================================
   14. PASAPORTE DIGITAL
   ===================================================== */

function renderPassport() {

    const vehicles = getUserData("vehicles");

    const selected = getVehicle(selectedVehicle) || vehicles[0];

    if (!selected) {
        return `
            <div class="panel">
                ${emptyMessage("Primero debes registrar un vehículo para generar su pasaporte digital.")}
            </div>
        `;
    }

    return `

    <div class="welcome">
        <div>
            <h3>Pasaporte digital vehicular</h3>
            <p>Consulta la ficha de identificación de tu vehículo.</p>
        </div>
    </div>

    <div class="panel">

        ${sectionHead("Seleccionar vehículo")}

        <label class="field">
            Vehículo

            <select id="passportVehicle">

                ${vehicles.map(v => `

                    <option
                        value="${v.id}"
                        ${v.id === selected.id ? "selected" : ""}>

                        ${escapeHTML(v.brand)} ${escapeHTML(v.model)}
                        - ${escapeHTML(v.plate)}

                    </option>

                `).join("")}

            </select>
        </label>

    </div>


    <div class="panel" style="margin-top:20px;">

        ${sectionHead("Pasaporte vehicular")}

        <div class="passport">

            <div class="qr-box" id="qrBox">
                Generando QR...
            </div>

            <div class="passport-info">

                <h2>
                    ${escapeHTML(selected.brand)}
                    ${escapeHTML(selected.model)}
                </h2>

                <p style="margin:12px 0;color:#91A4BD;">
                    Placa: ${escapeHTML(selected.plate)}
                </p>

                <p style="color:#91A4BD;">
                    Año: ${escapeHTML(selected.year)}
                </p>

                <p style="color:#91A4BD;">
                    Combustible: ${escapeHTML(selected.fuel)}
                </p>

                <p style="color:#91A4BD;">
                    Kilometraje: ${escapeHTML(selected.km)} km
                </p>

                <br>

                <span class="status good">
                    Vehículo registrado
                </span>

                <br><br>

                <button class="btn primary"
                        id="printPassport">
                    Imprimir ficha
                </button>

            </div>

        </div>

        <p style="font-size:11px;color:#91A4BD;margin-top:20px;">
            El QR identifica esta ficha de demostración.
            No representa una validación oficial de documentos.
        </p>

    </div>

    `;
}


/* GENERAR QR LOCALMENTE */

function generateQR() {

    const box = $("#qrBox");

    if (!box) return;

    const vehicle = getVehicle(selectedVehicle) ||
        getUserData("vehicles")[0];

    if (!vehicle) return;

    const payload = JSON.stringify({
        brand: vehicle.brand,
        model: vehicle.model,
        plate: vehicle.plate,
        year: vehicle.year
    });

    box.innerHTML = "";

    if (!window.QRCode) {
        box.textContent = "No se pudo cargar el generador QR.";
        return;
    }

    new QRCode(box, {
        text: payload,
        width: 145,
        height: 145,
        correctLevel: QRCode.CorrectLevel.M
    });
}


/* CARGAR LIBRERÍA QR */

function loadQR() {
    if (window.QRCode) return Promise.resolve();

    if (window.qrLoading) return window.qrLoading;

    window.qrLoading = new Promise((resolve, reject) => {

        const script = document.createElement("script");

        script.src =
            "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js";

        script.onload = resolve;
        script.onerror = reject;

        document.head.appendChild(script);

    });

    return window.qrLoading;
}


/* =====================================================
   15. ESTADO DE DOCUMENTOS
   ===================================================== */

function daysUntil(date) {
    if (!date) return Infinity;

    const now = new Date();
    now.setHours(0,0,0,0);

    const expiry = new Date(date + "T00:00:00");

    return Math.ceil(
        (expiry - now) / 86400000
    );
}

function statusHTML(date) {

    const days = daysUntil(date);

    if (days < 0) {
        return `<span class="status danger">Vencido</span>`;
    }

    if (days <= 30) {
        return `<span class="status warning">${days} días</span>`;
    }

    return `<span class="status good">Vigente</span>`;
}


/* =====================================================
   16. ALERTAS
   ===================================================== */

function updateAlerts() {

    const alerts = getUserData("documents").filter(d =>
        daysUntil(d.expiry) <= 30
    );

    $("#alertCount").textContent = alerts.length;

    return alerts;
}

$("#alertsBtn").addEventListener("click", () => {

    const alerts = updateAlerts();

    if (!alerts.length) {
        toast("No tienes alertas pendientes.");
        return;
    }

    const message = alerts.map(d =>
        `${d.type}: ${d.expiry} (${daysUntil(d.expiry)} días)`
    ).join(" | ");

    toast(message);

});


/* =====================================================
   17. RENDERIZAR PÁGINAS
   ===================================================== */

function renderPage() {

    const content = $("#pageContent");

    const renderers = {
        dashboard: renderDashboard,
        vehicles: renderVehicles,
        documents: renderDocuments,
        maintenance: renderMaintenance,
        parts: renderParts,
        tax: renderTax,
        history: renderHistory,
        passport: renderPassport
    };

    content.innerHTML = renderers[currentPage]();

    updateAlerts();

    if (currentPage === "passport") {
        selectedVehicle =
            getUserData("vehicles")[0]?.id || selectedVehicle;

        loadQR()
            .then(generateQR)
            .catch(() => {
                const box = $("#qrBox");
                if (box) box.textContent = "QR no disponible.";
            });
    }
}


/* =====================================================
   18. FORMULARIOS DINÁMICOS
   ===================================================== */

$("#pageContent").addEventListener("submit", function(e) {

    // Evita que el formulario especial se guarde dos veces
    if (e.target.id === "specialDocumentForm") return;

    if (!e.target.matches(".data-form")) return;

    e.preventDefault();

    const form = e.target;

    const data = Object.fromEntries(
        new FormData(form).entries()
    );

    if (!data.vehicleId &&
        ["documents","maintenance","parts","tax"].includes(currentPage)) {
        toast("Primero registra un vehículo.");
        return;
    }

   if (currentPage === "vehicles") {
    const plate = (data.plate || "").toUpperCase().trim();

    if (db.vehicles.some(v =>
        v.userId === currentUser.id &&
        v.plate.toUpperCase() === plate
    )) {
        toast("Esta placa ya está registrada.");
        return;
    }

    db.vehicles.push({
        id: uid(),
        userId: currentUser.id,
        ...data,
        plate
    });

    addHistory(
        "Vehículo registrado",
        `${data.brand} ${data.model} - ${plate}`
    );

    toast("Vehículo registrado correctamente.");
}


    else if (currentPage === "maintenance") {

        db.maintenance.push({
            id: uid(),
            userId: currentUser.id,
            ...data
        });

        addHistory(
            "Mantenimiento registrado",
            `${data.type} - ${vehicleName(data.vehicleId)}`,
            data.vehicleId
        );

        toast("Mantenimiento registrado.");
    }


    else if (currentPage === "parts") {

        db.parts.push({
            id: uid(),
            userId: currentUser.id,
            ...data
        });

        addHistory(
            "Repuesto registrado",
            `${data.name} - ${vehicleName(data.vehicleId)}`,
            data.vehicleId
        );

        toast("Repuesto registrado.");
    }


    else if (currentPage === "tax") {

        db.taxes.push({
            id: uid(),
            userId: currentUser.id,
            ...data
        });

        addHistory(
            "Pago registrado",
            `${data.type} - ${vehicleName(data.vehicleId)}`,
            data.vehicleId
        );

        toast("Pago registrado.");
    }


    saveDB();

    renderPage();

});
let activeDocumentIndex = null;
const documentTypes = [
    {
        type: "SOAT",
        fields: [
            ["number", "Número de póliza"],
            ["issuer", "Compañía aseguradora"],
            ["issue", "Fecha de emisión"],
            ["expiry", "Fecha de vencimiento"]
        ]
    },
    {
        type: "Revisión técnica",
        fields: [
            ["number", "Número de certificado"],
            ["issuer", "Centro de inspección"],
            ["issue", "Fecha de inspección"],
            ["expiry", "Fecha de vencimiento"]
        ]
    },
    {
        type: "Impuesto vehicular",
        fields: [
            ["number", "Número de operación"],
            ["issuer", "Entidad recaudadora"],
            ["issue", "Fecha de pago"],
            ["taxYear", "Año tributario"],
            ["amount", "Monto pagado"]
        ]
    }
];

function openDocumentForm(index) {
    const category = documentTypes[index];
    if (!category) return;

     activeDocumentIndex = index;

    const container = $("#documentCaptureForm");

    container.innerHTML = `
        <div class="panel document-form">
            <div class="section-head">
                <h3>Registrar ${category.type}</h3>
                <button type="button" class="table-action" id="closeDocumentForm">
                    Cerrar ✕
                </button>
            </div>

            <form id="specialDocumentForm" class="data-form">
                <input type="hidden" name="type" value="${category.type}">

                <div class="form-grid">
                    ${vehicleSelect()}

                    ${category.fields.map(([name, label]) => `
                        <label class="field">
                            ${label}
                            <input name="${name}"
                                type="${name === "issue" || name === "expiry" ? "date" : name === "amount" || name === "taxYear" ? "number" : "text"}"
                                ${["number","issuer","amount"].includes(name) ? "" : "required"}>
                        </label>
                    `).join("")}
                </div>

                <div class="form-actions">
                    <button type="submit" class="btn primary">
                        Guardar documento →
                    </button>
                </div>
            </form>
        </div>
    `;

    container.scrollIntoView({ behavior: "smooth" });
}

/* =====================================================
   19. ACCIONES DINÁMICAS
   ===================================================== */

$("#pageContent").addEventListener("click", function(e) {

    const pageButton = e.target.closest("[data-page]");

    if (pageButton) {
        navigate(pageButton.dataset.page);
        return;
    }

    const actionButton = e.target.closest("[data-action]");

    if (actionButton?.dataset.action === "new-vehicle") {
        navigate("vehicles");
        return;
    }

    const deleteButton = e.target.closest("[data-delete]");

    if (deleteButton) {

        const collection = deleteButton.dataset.delete;
        const id = deleteButton.dataset.id;

        if (!confirm("¿Deseas eliminar este registro?")) return;

        const item = db[collection].find(x =>
            x.id === id && x.userId === currentUser.id
        );

        if (!item) return;

        db[collection] = db[collection].filter(x =>
            !(x.id === id && x.userId === currentUser.id)
        );

        addHistory(
            "Registro eliminado",
            `Se eliminó un registro de ${collection}`
        );

        saveDB();
        renderPage();

        toast("Registro eliminado.");

        return;
    }

});
/* BOTONES DE CÁMARA Y SUBIDA DE DOCUMENTOS */

$("#pageContent").addEventListener("click", e => {

    const cameraButton = e.target.closest("[data-document-camera]");
    const uploadButton = e.target.closest("[data-document-upload]");

    if (!cameraButton && !uploadButton) return;

    activeDocumentIndex = Number(
        cameraButton
            ? cameraButton.dataset.documentCamera
            : uploadButton.dataset.documentUpload
    );

    pendingCapture = "document";

    const input = cameraButton
        ? $("#cameraInput")
        : $("#fileInput");

    input.value = "";
    input.click();
});


/* PROCESAR FOTOGRAFÍA DEL DOCUMENTO */

async function processDocumentPhoto(file) {

    try {
        toast("Leyendo información del documento...");

        const compressed = await compressImage(file);
      if (pendingCapture === "document") {
    await processDocumentPhoto(file);
    return;
}
        const text = await recognizeText(compressed);

        openDocumentForm(activeDocumentIndex);

        const form = $("#specialDocumentForm");

        if (!form) return;

        // Número o código: intenta reconocer una secuencia alfanumérica
        const numberMatch = text.match(/\b[A-Z0-9-]{6,20}\b/);

        if (numberMatch) {
            form.elements.number.value = numberMatch[0];
        }

        // Extraer fechas con formato DD/MM/AAAA
        const dates = text.match(/\b\d{2}[/-]\d{2}[/-]\d{4}\b/g) || [];

        const convertDate = value => {
            const parts = value.split(/[/-]/);
            return `${parts[2]}-${parts[1]}-${parts[0]}`;
        };

        const issue = form.elements.issue;
        const expiry = form.elements.expiry;

        if (issue && dates[0]) {
            issue.value = convertDate(dates[0]);
        }

        if (expiry && dates[1]) {
            expiry.value = convertDate(dates[1]);
        }

        // Intentar reconocer el monto
        const amountMatch = text.match(/(?:S\/|S\.|SOLES)\s*(\d+(?:[.,]\d{1,2})?)/);

        if (form.elements.amount && amountMatch) {
            form.elements.amount.value =
                amountMatch[1].replace(",", ".");
        }

        // Intentar reconocer el año tributario
        const yearMatch = text.match(/\b20\d{2}\b/);

        if (form.elements.taxYear && yearMatch) {
            form.elements.taxYear.value = yearMatch[0];
        }

        toast("Datos identificados. Verifica y completa los campos.");

    } catch (error) {
        console.error(error);
        toast("No se pudo leer el documento. Ingresa los datos manualmente.");
        openDocumentForm(activeDocumentIndex);
    }
}
/* GUARDAR DOCUMENTO ESPECIAL */

$("#pageContent").addEventListener("submit", e => {

    if (e.target.id !== "specialDocumentForm") return;

    e.preventDefault();

    const form = e.target;

    const data = Object.fromEntries(
        new FormData(form).entries()
    );

    if (!data.vehicleId) {
        toast("Selecciona un vehículo.");
        return;
    }

    db.documents.push({
        id: uid(),
        userId: currentUser.id,
        ...data
    });

    addHistory(
        "Documento registrado",
        `${data.type} - ${vehicleName(data.vehicleId)}`,
        data.vehicleId
    );

    saveDB();

    toast("Documento registrado correctamente.");

    renderPage();
});


/* =====================================================
   20. CÁMARA Y FOTOGRAFÍAS
   ===================================================== */

$$("[data-camera]").forEach(button => {

    button.addEventListener("click", () => {

        pendingCapture = button.dataset.camera;

        $("#cameraInput").click();

    });

});


$("#fileInput").addEventListener("change", handleCapture);
$("#cameraInput").addEventListener("change", handleCapture);


async function handleCapture(e) {

    const file = e.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
        toast("Selecciona una fotografía válida.");
        return;
    }

    if (file.size > 10 * 1024 * 1024) {
        toast("La imagen debe pesar menos de 10 MB.");
        return;
    }

    try {

        const compressed = await compressImage(file);

        if (pendingCapture === "vehicle") {
            const input = $('[name="photo"]');

            if (input) {
                input.value = compressed;
            }
        }

        toast("Fotografía preparada correctamente.");

    } catch {
        toast("No se pudo procesar la fotografía.");
    }

    e.target.value = "";

    pendingCapture = null;

}


/* COMPRESIÓN DE IMÁGENES */

function compressImage(file) {

    return new Promise((resolve, reject) => {

        const reader = new FileReader();

        reader.onload = () => {

            const img = new Image();

            img.onload = () => {

                const canvas = document.createElement("canvas");

                const maxWidth = 900;

                const scale = Math.min(
                    1,
                    maxWidth / img.width
                );

                canvas.width = img.width * scale;
                canvas.height = img.height * scale;

                const ctx = canvas.getContext("2d");

                ctx.drawImage(
                    img,
                    0,
                    0,
                    canvas.width,
                    canvas.height
                );

                resolve(
                    canvas.toDataURL("image/jpeg", 0.65)
                );

            };

            img.onerror = reject;
            img.src = reader.result;

        };

        reader.onerror = reject;
        reader.readAsDataURL(file);

    });

}


/* =====================================================
   21. SELECTOR DE VEHÍCULO PARA QR
   ===================================================== */

$("#pageContent").addEventListener("change", function(e) {

    if (e.target.id === "passportVehicle") {

        selectedVehicle = e.target.value;

        generateQR();

    }

});


/* =====================================================
   22. IMPRESIÓN DEL PASAPORTE
   ===================================================== */

$("#pageContent").addEventListener("click", function(e) {

    if (e.target.id !== "printPassport") return;

    const vehicle = getVehicle(selectedVehicle) ||
        getUserData("vehicles")[0];

    if (!vehicle) return;

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
        toast("Permite las ventanas emergentes para imprimir.");
        return;
    }

    printWindow.document.write(`
        <!DOCTYPE html>
        <html lang="es">
        <head>
            <meta charset="UTF-8">
            <title>Pasaporte vehicular</title>
            <style>
                body {
                    font-family: Arial;
                    padding: 40px;
                    color: #172338;
                }
                h1 { color: #087F91; }
                .card {
                    border: 1px solid #ccc;
                    padding: 25px;
                    border-radius: 15px;
                }
            </style>
        </head>
        <body>
            <h1>YUYAYMOTOR</h1>
            <h2>Pasaporte digital vehicular</h2>
            <div class="card">
                <h3>${escapeHTML(vehicle.brand)} ${escapeHTML(vehicle.model)}</h3>
                <p>Placa: ${escapeHTML(vehicle.plate)}</p>
                <p>Año: ${escapeHTML(vehicle.year)}</p>
                <p>Combustible: ${escapeHTML(vehicle.fuel)}</p>
                <p>Kilometraje: ${escapeHTML(vehicle.km)} km</p>
            </div>
            <p>Ficha informativa de demostración.</p>
            <script>
                window.onload = () => window.print();
            <\/script>
        </body>
        </html>
    `);

    printWindow.document.close();

});


/* =====================================================
   23. INICIALIZACIÓN
   ===================================================== */

document.addEventListener("DOMContentLoaded", () => {

    restoreSession();

    console.log(
        "YUYAYMOTOR iniciado correctamente."
    );

});
/* =====================================================
   CÁMARA Y RECONOCIMIENTO OCR
   ===================================================== */

function prepareCameraInputs() {
    let camera = $("#cameraInput");
    let file = $("#fileInput");

    if (!camera) {
        camera = document.createElement("input");
        camera.id = "cameraInput";
        camera.type = "file";
        camera.accept = "image/*";
        camera.capture = "environment";
        camera.hidden = true;
        document.body.appendChild(camera);
    }

    if (!file) {
        file = document.createElement("input");
        file.id = "fileInput";
        file.type = "file";
        file.accept = "image/*";
        file.hidden = true;
        document.body.appendChild(file);
    }

    camera.addEventListener("change", handleCapture);
    file.addEventListener("change", handleCapture);
}

$("#pageContent").addEventListener("click", e => {
    const button = e.target.closest("[data-camera]");
    if (!button) return;

    pendingCapture = button.dataset.camera;

    const input = $("#cameraInput");
    input.value = "";
    input.click();
});


async function loadOCR() {
    if (window.Tesseract) return;

    if (window.ocrLoading) return window.ocrLoading;

    window.ocrLoading = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
    });

    return window.ocrLoading;
}


async function recognizeText(image) {
    await loadOCR();

    const result = await Tesseract.recognize(
        image,
        "spa+eng"
    );

    return result.data.text.toUpperCase();
}


function recognizeVehicleData(text) {
    const plate = text.match(/\b[A-Z]{3}[- ]?\d{3}\b|\b[A-Z]\d{3}[- ]?[A-Z]{3}\b/);

    const year = text.match(/\b(19[8-9]\d|20[0-3]\d)\b/);

    const brands = [
        "TOYOTA","NISSAN","HYUNDAI","KIA","CHEVROLET",
        "MITSUBISHI","VOLKSWAGEN","SUZUKI","MAZDA",
        "FORD","HONDA","SUBARU","RENAULT","JAC",
        "DFSK","CHANGAN","ISUZU","MERCEDES","BMW"
    ];

    const brand = brands.find(b => text.includes(b));

    return {
        plate: plate ? plate[0].replace(/\s/g,"-") : "",
        year: year ? year[0] : "",
        brand: brand || ""
    };
}


function recognizePartBrand(text) {
    const brands = [
        "BOSCH","DENSO","NGK","MANN","MANN-FILTER",
        "MAHLE","GATES","SKF","INA","NTN","NSK",
        "BREMBO","MONROE","KYB","SACHS","VALEO",
        "DELPHI","GMB","AISIN","EXEDY","MOBIL",
        "CASTROL","FRAM","DONALDSON","WIX"
    ];

    return brands.find(brand => text.includes(brand)) || "";
}


async function handleCapture(e) {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
        toast("Selecciona una imagen válida.");
        return;
    }

    if (file.size > 10 * 1024 * 1024) {
        toast("La imagen debe pesar menos de 10 MB.");
        return;
    }

    try {
        toast("Procesando fotografía...");

        const compressed = await compressImage(file);

        if (pendingCapture === "vehicle-photo") {
            const photoInput = $('[name="photo"]');

            if (photoInput) photoInput.value = compressed;

            const status = $("#vehiclePhotoStatus");
            if (status) status.textContent = "Fotografía del vehículo cargada.";
        }

        if (pendingCapture === "vehicle-doc") {
            const text = await recognizeText(compressed);
            const data = recognizeVehicleData(text);

            if (data.plate && $('[name="plate"]')) {
                $('[name="plate"]').value = data.plate;
            }

            if (data.year && $('[name="year"]')) {
                $('[name="year"]').value = data.year;
            }

            if (data.brand && $('[name="brand"]')) {
                $('[name="brand"]').value = data.brand;
            }

            toast(
                data.plate || data.brand || data.year
                    ? "Datos identificados. Revisa el formulario."
                    : "No se identificaron datos con claridad. Completa manualmente."
            );
        }

        if (pendingCapture === "part") {
            const photoInput = $('[name="photo"]');

            if (photoInput) photoInput.value = compressed;

            const text = await recognizeText(compressed);
            const brand = recognizePartBrand(text);

            if (brand && $('[name="brand"]')) {
                $('[name="brand"]').value = brand;
            }

            const status = $("#partPhotoStatus");
            if (status) {
                status.textContent = brand
                    ? `Marca identificada: ${brand}`
                    : "No se identificó la marca. Puedes ingresarla manualmente.";
            }

            toast(brand ? `Marca identificada: ${brand}` : "Fotografía cargada. Ingresa la marca manualmente.");
        }

    } catch (error) {
        console.error(error);
        toast("No se pudo procesar la imagen. Intenta nuevamente.");
    }

    e.target.value = "";
    pendingCapture = null;
}


/* =====================================================
   GENERAR PDF DE DOCUMENTOS
   ===================================================== */

function generateDocumentPDF(id) {
    const documentRecord = getUserData("documents")
        .find(d => d.id === id);

    if (!documentRecord) return;

    const vehicle = getVehicle(documentRecord.vehicleId);

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
        toast("Permite las ventanas emergentes para generar el PDF.");
        return;
    }

    printWindow.document.write(`
        <!DOCTYPE html>
        <html lang="es">
        <head>
            <meta charset="UTF-8">
            <title>Documento YUYAYMOTOR</title>
            <style>
                body {
                    font-family: Arial, sans-serif;
                    padding: 40px;
                    color: #172338;
                }
                .header {
                    border-bottom: 3px solid #087F91;
                    padding-bottom: 15px;
                }
                .card {
                    border: 1px solid #ddd;
                    padding: 25px;
                    border-radius: 12px;
                    margin-top: 25px;
                }
                .row {
                    margin: 15px 0;
                }
                .label {
                    color: #65748b;
                    font-size: 12px;
                }
                .value {
                    font-weight: bold;
                    margin-top: 5px;
                }
            </style>
        </head>
        <body>
            <div class="header">
                <h1>YUYAYMOTOR</h1>
                <p>Registro de gestión documentaria vehicular</p>
            </div>

            <div class="card">
                <h2>${escapeHTML(documentRecord.type)}</h2>

                <div class="row">
                    <div class="label">Vehículo</div>
                    <div class="value">${escapeHTML(vehicle ? vehicle.brand + " " + vehicle.model : "No disponible")}</div>
                </div>

                <div class="row">
                    <div class="label">Placa</div>
                    <div class="value">${escapeHTML(vehicle?.plate || "-")}</div>
                </div>

                <div class="row">
                    <div class="label">Número o código</div>
                    <div class="value">${escapeHTML(documentRecord.number || "-")}</div>
                </div>

                <div class="row">
                    <div class="label">Entidad emisora</div>
                    <div class="value">${escapeHTML(documentRecord.issuer || "-")}</div>
                </div>

                <div class="row">
                    <div class="label">Fecha de emisión</div>
                    <div class="value">${escapeHTML(documentRecord.issue || "-")}</div>
                </div>

                <div class="row">
                    <div class="label">Fecha de vencimiento / periodo</div>
                    <div class="value">${escapeHTML(documentRecord.expiry || documentRecord.taxYear || "-")}</div>
                </div>

                <div class="row">
                    <div class="label">Monto</div>
                    <div class="value">${escapeHTML(documentRecord.amount || "-")} ${documentRecord.amount ? "S/" : ""}</div>
                </div>
            </div>

            <p style="margin-top:30px;font-size:12px;color:#65748b">
                Registro informativo generado por YUYAYMOTOR.
                No reemplaza el documento oficial emitido por la entidad correspondiente.
            </p>

            <script>
                window.onload = () => window.print();
            <\/script>
        </body>
        </html>
    `);

    printWindow.document.close();
}


/* ACCIÓN PDF */

$("#pageContent").addEventListener("click", e => {
    const button = e.target.closest("[data-pdf]");
    if (button) generateDocumentPDF(button.dataset.pdf);
});


/* INICIAR CÁMARA */

prepareCameraInputs();