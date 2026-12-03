const DOCTOR_WHATSAPP_NUMBER = "917000038422";
const DOCTOR_DISPLAY_NUMBER = "+91 7000038422";

let latitude = null;
let longitude = null;
let selectedPhotoFile = null;
let selectedPhotoPreviewUrl = null;
let biteTimerInterval = null;
let adminSearchTimer = null;

function setStatusMessage(elementId, text, type = "") {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.textContent = text;
    el.className = "status-msg" + (type ? " " + type : "");
}

function normalizeClientMobile(raw) {
    let digits = String(raw || "").replace(/[^\d]/g, "");
    if (digits.startsWith("91") && digits.length === 12) {
        digits = digits.slice(2);
    } else if (digits.startsWith("0") && digits.length === 11) {
        digits = digits.slice(1);
    }
    return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

// Snake Reference Image Gallery
async function loadSnakeGallery() {
    const galleryEl = document.getElementById("snakeGallery");
    if (!galleryEl) return;

    let snakes = [];
    try {
        const res = await fetch("assets/snakes/gallery.json");
        if (res.ok) {
            const payload = await res.json();
            snakes = payload.snakes || [];
        }
    } catch (_) {}

    galleryEl.innerHTML = "";

    snakes.forEach(snake => {
        const card = document.createElement("article");
        card.className = "card snake-card";
        card.dataset.formValue = snake.formValue;

        const img = document.createElement("img");
        img.src = snake.image;
        img.alt = `${snake.commonName} (${snake.scientificName}) educational reference diagram`;
        img.loading = "lazy";

        const body = document.createElement("div");
        body.className = "snake-card-body";

        const title = document.createElement("h3");
        title.textContent = snake.commonName;

        const sci = document.createElement("div");
        sci.className = "snake-scientific";
        sci.textContent = snake.scientificName;

        const desc = document.createElement("p");
        desc.textContent = snake.description;

        const attr = document.createElement("div");
        attr.className = "snake-attribution";
        attr.textContent = `Source: ${snake.attribution} | License: ${snake.license}`;

        const selectBtn = document.createElement("button");
        selectBtn.type = "button";
        selectBtn.className = snake.id === "unknown-snake" ? "btn" : "btn secondary";
        selectBtn.textContent = snake.id === "unknown-snake"
            ? "Select Unknown Snake"
            : `Use "${snake.commonName}" Reference`;

        selectBtn.onclick = () => {
            const dropdown = document.getElementById("snakeReference");
            dropdown.value = snake.formValue;
            syncGalleryHighlight();
            document.getElementById("emergency").scrollIntoView({ behavior: "smooth" });
        };

        body.append(title, sci, desc, attr, selectBtn);
        card.append(img, body);
        galleryEl.appendChild(card);
    });
}

function syncGalleryHighlight() {
    const selectedVal = document.getElementById("snakeReference").value;
    document.querySelectorAll(".snake-card").forEach(card => {
        if (card.dataset.formValue === selectedVal) {
            card.classList.add("selected");
        } else {
            card.classList.remove("selected");
        }
    });
    updateIdentificationDistinction();
}

function updateIdentificationDistinction() {
    const refVal = document.getElementById("snakeReference").value;
    document.getElementById("summaryRefText").textContent = refVal
        ? `${refVal} (Educational gallery reference only)`
        : "None selected";

    document.getElementById("summaryPhotoText").textContent = selectedPhotoFile
        ? `Uploaded file: ${selectedPhotoFile.name} (${Math.round(selectedPhotoFile.size / 1024)} KB)`
        : "Not uploaded";
}

// Photo upload validation & preview
function handlePhotoChange() {
    const input = document.getElementById("photo");
    const file = input.files && input.files[0];

    if (!file) {
        removeSelectedPhoto();
        return;
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
        alert("Invalid file type. Please choose a JPEG, PNG, or WebP image.");
        removeSelectedPhoto();
        return;
    }

    const maxBytes = 5 * 1024 * 1024;
    if (file.size > maxBytes) {
        alert("File size exceeds 5 MB. Please upload a smaller photograph.");
        removeSelectedPhoto();
        return;
    }

    selectedPhotoFile = file;
    if (selectedPhotoPreviewUrl) {
        URL.revokeObjectURL(selectedPhotoPreviewUrl);
    }
    selectedPhotoPreviewUrl = URL.createObjectURL(file);

    document.getElementById("photoPreviewImg").src = selectedPhotoPreviewUrl;
    document.getElementById("photoPreviewContainer").classList.remove("hidden");
    updateIdentificationDistinction();
}

function removeSelectedPhoto() {
    const input = document.getElementById("photo");
    input.value = "";
    selectedPhotoFile = null;
    if (selectedPhotoPreviewUrl) {
        URL.revokeObjectURL(selectedPhotoPreviewUrl);
        selectedPhotoPreviewUrl = null;
    }
    document.getElementById("photoPreviewImg").src = "";
    document.getElementById("photoPreviewContainer").classList.add("hidden");
    updateIdentificationDistinction();
}

// Exclusive checklist handling for "No symptoms reported" / "Unknown / Unable to assess"
function handleExclusiveChecklist(changedBox) {
    if (!changedBox.checked) return;
    const allBoxes = document.querySelectorAll("#dangerSigns input[type='checkbox']");
    allBoxes.forEach(box => {
        if (box !== changedBox) {
            box.checked = false;
        }
    });
}

// GPS location (requested strictly on explicit user click)
function getLocation() {
    if (!navigator.geolocation) {
        setStatusMessage("locationMessage", "GPS is not supported by this browser. Please enter the location manually below.", "error");
        return;
    }

    setStatusMessage("locationMessage", "Requesting GPS permission from your device...", "");

    navigator.geolocation.getCurrentPosition(
        position => {
            latitude = Number(position.coords.latitude.toFixed(6));
            longitude = Number(position.coords.longitude.toFixed(6));

            document.getElementById("latitude").value = latitude;
            document.getElementById("longitude").value = longitude;
            document.getElementById("latitudeDisplay").value = latitude;
            document.getElementById("longitudeDisplay").value = longitude;

            setStatusMessage(
                "locationMessage",
                `GPS coordinates captured (${latitude}, ${longitude}). You may also add a landmark below.`,
                "success"
            );
        },
        err => {
            let reason = "Location permission denied or unavailable.";
            if (err && err.code === 1) {
                reason = "GPS permission was denied. Please enter your village, landmark, or address manually below.";
            } else if (err && err.code === 2) {
                reason = "GPS position unavailable. Please enter your location manually below.";
            } else if (err && err.code === 3) {
                reason = "GPS request timed out. Please enter your location manually below.";
            }
            setStatusMessage("locationMessage", reason, "error");
        },
        {
            enableHighAccuracy: true,
            timeout: 12000,
            maximumAge: 0
        }
    );
}

// Elapsed time tracker
function startBiteTimer() {
    const date = document.getElementById("biteDate").value;
    const time = document.getElementById("biteTime").value;

    if (!date || !time) {
        alert("Please enter the incident date and approximate bite time first.");
        return;
    }

    const incident = new Date(`${date}T${time}`);
    if (Number.isNaN(incident.getTime()) || incident.getTime() > Date.now()) {
        alert("Please enter a valid incident date and time (not in the future).");
        return;
    }

    clearInterval(biteTimerInterval);

    function updateTimer() {
        const elapsed = Math.max(0, Date.now() - incident.getTime());
        const seconds = Math.floor(elapsed / 1000);
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const remainingSeconds = seconds % 60;
        document.getElementById("elapsedTime").textContent =
            `${hours}h ${minutes}m ${remainingSeconds}s`;
    }

    updateTimer();
    biteTimerInterval = setInterval(updateTimer, 1000);
}

function formatWhatsAppHandoverMessage(c) {
    const dangerList = (c.dangerSigns && c.dangerSigns.length > 0)
        ? c.dangerSigns.map(s => `- ${s}`).join("\n")
        : "- None selected";

    const ageStr = (c.age !== null && c.age !== undefined && c.age !== "")
        ? String(c.age)
        : "Not provided";

    const latStr = (c.location && c.location.latitude !== null && c.location.latitude !== undefined)
        ? String(c.location.latitude)
        : "Not provided";

    const lngStr = (c.location && c.location.longitude !== null && c.location.longitude !== undefined)
        ? String(c.location.longitude)
        : "Not provided";

    const locText = (c.location && c.location.address)
        ? c.location.address
        : (latStr !== "Not provided" ? `GPS (${latStr}, ${lngStr})` : "Not provided");

    const notesParts = [];
    if (c.bodyLocation) notesParts.push(`Bite site: ${c.bodyLocation}`);
    if (c.additionalNotes) notesParts.push(c.additionalNotes);

    return [
        "SARP-RAKSHAK LITE – PATIENT HANDOVER",
        `Case ID: ${c.caseId}`,
        `Patient Name: ${c.patientName}`,
        `Patient Mobile: ${c.mobile}`,
        `Patient Age: ${ageStr}`,
        `Incident Date: ${c.biteDate}`,
        `Approximate Bite Time: ${c.biteTime}`,
        `Selected Snake Reference: ${c.snakeReference} (Educational reference only)`,
        `Actual Photo Available: ${c.uploadedPhoto ? "Yes (attach manually in WhatsApp)" : "No"}`,
        `Patient Location: ${locText}`,
        `Latitude: ${latStr}`,
        `Longitude: ${lngStr}`,
        "DANGER-SIGN CHECKLIST:",
        dangerList,
        `Additional Notes: ${notesParts.join(" | ") || "None"}`,
        `Case Created At: ${c.createdAt}`,
        "Important Notice:",
        "This information is for medical handover only. Clinical assessment and treatment decisions must be made by a qualified medical professional."
    ].join("\n");
}

// Validate, confirm, save case, and open WhatsApp handover
async function submitAndPrepareHandover() {
    const biteDate = document.getElementById("biteDate").value;
    const biteTime = document.getElementById("biteTime").value;
    const snakeReference = document.getElementById("snakeReference").value;
    const patientName = document.getElementById("formPatientName").value.trim();
    const patientMobile = normalizeClientMobile(document.getElementById("formPatientMobile").value);
    const patientAge = document.getElementById("formPatientAge").value.trim();

    if (!patientName || patientName.length < 2) {
        alert("Please enter the patient name (at least 2 characters).");
        document.getElementById("formPatientName").focus();
        return;
    }
    if (!patientMobile) {
        alert("Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.");
        document.getElementById("formPatientMobile").focus();
        return;
    }
    if (patientAge !== "" && (!Number.isInteger(Number(patientAge)) || Number(patientAge) < 0 || Number(patientAge) > 120)) {
        alert("Please enter a valid age between 0 and 120.");
        document.getElementById("formPatientAge").focus();
        return;
    }
    if (!biteDate || !biteTime || !snakeReference) {
        alert("Please fill in Date of Incident, Approximate Bite Time, and Snake Identification Selection.");
        return;
    }

    const confirmed = window.confirm(
        "Save this emergency case and open WhatsApp handover to Doctor (+91 7000038422)?\n\nReminder: Do not delay hospital transport."
    );
    if (!confirmed) return;

    const btn = document.getElementById("shareDoctorBtn");
    btn.disabled = true;
    setStatusMessage("caseMessage", "Saving emergency case record...", "");

    const formData = new FormData();
    formData.append("patientName", patientName);
    formData.append("mobile", patientMobile);
    formData.append("age", patientAge);
    formData.append("biteDate", biteDate);
    formData.append("biteTime", biteTime);
    formData.append("bodyLocation", document.getElementById("bodyLocation").value.trim());
    formData.append("snakeReference", snakeReference);
    formData.append("address", document.getElementById("address").value.trim());
    formData.append("latitude", latitude !== null ? String(latitude) : "");
    formData.append("longitude", longitude !== null ? String(longitude) : "");
    formData.append("symptomNotes", document.getElementById("symptomNotes").value.trim());
    formData.append("additionalNotes", document.getElementById("additionalNotes").value.trim());

    document.querySelectorAll("#dangerSigns input:checked").forEach(item => {
        formData.append("dangerSigns", item.value);
    });

    if (selectedPhotoFile) {
        formData.append("photo", selectedPhotoFile);
    }

    try {
        const response = await fetch("/api/cases", {
            method: "POST",
            body: formData
        });

        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.error || "Failed to save emergency case.");
        }

        const savedCase = data.case;
        document.getElementById("formPatientId").value = savedCase.caseId;

        const handoverText = formatWhatsAppHandoverMessage(savedCase);
        window.lastHandoverMessage = handoverText;

        const encodedText = encodeURIComponent(handoverText);
        const waUrl = `https://wa.me/${DOCTOR_WHATSAPP_NUMBER}?text=${encodedText}`;
        const smsUrl = `sms:+${DOCTOR_WHATSAPP_NUMBER}?body=${encodedText}`;

        const hasPhoto = Boolean(savedCase.uploadedPhoto && selectedPhotoPreviewUrl);
        const photoInstructionsHtml = hasPhoto
            ? `
                <div class="notice danger-notice">
                    <strong>Manual Photo Attachment Required in WhatsApp:</strong>
                    WhatsApp links prefill text only and cannot attach images automatically. After opening WhatsApp, tap the <strong>paperclip / attach icon</strong> in the chat with <strong>${DOCTOR_DISPLAY_NUMBER}</strong> and select your snake photograph manually.
                    <div class="btn-row">
                        <a class="btn secondary" href="${selectedPhotoPreviewUrl}" download="${savedCase.uploadedPhoto}">Download Saved Photo</a>
                        <button type="button" class="btn outline-btn" onclick="sharePhotoViaWebShare('${savedCase.uploadedPhoto}')">Share Photo File (If Supported)</button>
                    </div>
                </div>
            `
            : "";

        document.getElementById("handover").innerHTML = `
            <div class="notice success-notice">
                <h3>Case Saved — Ready for Doctor Handover</h3>
                <p><strong>Unique Case ID:</strong> ${savedCase.caseId}</p>
                <p><strong>Designated Doctor WhatsApp:</strong> ${DOCTOR_DISPLAY_NUMBER}</p>
                <p><strong>Important:</strong> Your message has NOT been sent automatically. Review the message below and press <strong>Send</strong> inside WhatsApp.</p>

                <pre class="handover-preview" id="handoverPreviewText"></pre>

                ${photoInstructionsHtml}

                <div class="btn-row">
                    <a class="btn whatsapp-btn" href="${waUrl}" target="_blank" rel="noopener noreferrer">
                        Open WhatsApp Chat (${DOCTOR_DISPLAY_NUMBER})
                    </a>
                </div>
                <div class="btn-row">
                    <button type="button" class="btn secondary" onclick="copyHandover()">Copy Message</button>
                    <a class="btn outline-btn" href="${smsUrl}">Send Text via SMS (Text-Only Backup)</a>
                </div>
            </div>
        `;

        document.getElementById("handoverPreviewText").textContent = handoverText;

        setStatusMessage(
            "caseMessage",
            `Case ${savedCase.caseId} saved. Opening WhatsApp—please press Send inside WhatsApp to complete handover.`,
            "success"
        );

        // Open WhatsApp with prefilled doctor number and message
        window.open(waUrl, "_blank", "noopener,noreferrer");
    } catch (error) {
        setStatusMessage("caseMessage", error.message, "error");
    } finally {
        btn.disabled = false;
    }
}

async function sharePhotoViaWebShare(filename) {
    if (!selectedPhotoFile || !navigator.canShare || !navigator.share) {
        alert("Direct file sharing is not supported in this browser. Please download the photo or select it from your gallery inside WhatsApp.");
        return;
    }
    try {
        const shareFile = new File([selectedPhotoFile], filename || selectedPhotoFile.name, {
            type: selectedPhotoFile.type
        });
        if (navigator.canShare({ files: [shareFile] })) {
            await navigator.share({
                title: "Sarp-Rakshak Snake Photograph",
                text: "Snake photograph for medical handover",
                files: [shareFile]
            });
        } else {
            alert("Your browser does not allow sharing image files directly. Please attach the photo manually in WhatsApp.");
        }
    } catch (_) {}
}

function copyHandover() {
    if (!window.lastHandoverMessage) return;
    navigator.clipboard.writeText(window.lastHandoverMessage).then(() => {
        alert(`Handover message copied. You can paste and send it to ${DOCTOR_DISPLAY_NUMBER}.`);
    }).catch(() => {
        alert(`Clipboard copy blocked. Please select and copy the text box above manually (Doctor: ${DOCTOR_DISPLAY_NUMBER}).`);
    });
}

function generateQR() {
    const container = document.getElementById("qrCode");
    container.innerHTML = "";
    if (typeof QRCode === "undefined") {
        container.textContent = window.location.origin + "/#emergency";
        return;
    }
    new QRCode(container, {
        text: window.location.origin + "/#emergency",
        width: 180,
        height: 180
    });
}

// Doctor / Admin Dashboard
async function checkAdminSession() {
    try {
        const res = await fetch("/api/auth/admin-me");
        if (res.ok) {
            document.getElementById("adminLoginBox").classList.add("hidden");
            document.getElementById("adminDashboardWrapper").classList.remove("hidden");
            await loadAdminCases();
        }
    } catch (_) {}
}

async function adminLogin() {
    const username = document.getElementById("adminUsername").value.trim();
    const password = document.getElementById("adminPassword").value;

    if (!username || !password) {
        setStatusMessage("adminMessage", "Please enter both username and password.", "error");
        return;
    }

    try {
        const response = await fetch("/api/auth/admin-login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.error || "Admin login failed.");
        }

        document.getElementById("adminPassword").value = "";
        document.getElementById("adminLoginBox").classList.add("hidden");
        document.getElementById("adminDashboardWrapper").classList.remove("hidden");
        setStatusMessage("adminMessage", "Doctor/Admin authenticated.", "success");
        await loadAdminCases();
    } catch (error) {
        setStatusMessage("adminMessage", error.message, "error");
    }
}

async function adminLogout() {
    try {
        await fetch("/api/auth/admin-logout", { method: "POST" });
    } catch (_) {}
    document.getElementById("adminDashboard").innerHTML = "";
    document.getElementById("adminDashboardWrapper").classList.add("hidden");
    document.getElementById("adminLoginBox").classList.remove("hidden");
    setStatusMessage("adminMessage", "Doctor/Admin logged out.", "success");
}

function debouncedAdminSearch() {
    clearTimeout(adminSearchTimer);
    adminSearchTimer = setTimeout(loadAdminCases, 250);
}

async function loadAdminCases() {
    const q = document.getElementById("adminSearchInput").value.trim();
    const statusFilter = document.getElementById("adminStatusFilter").value;

    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (statusFilter && statusFilter !== "All") params.set("status", statusFilter);

    try {
        const response = await fetch("/api/admin/cases?" + params.toString());
        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.error || "Unable to load cases.");
        }

        const container = document.getElementById("adminDashboard");
        container.innerHTML = "";

        if (!data.cases || data.cases.length === 0) {
            const empty = document.createElement("p");
            empty.textContent = "No emergency cases found matching your filter.";
            container.appendChild(empty);
            return;
        }

        data.cases.forEach(item => {
            const card = document.createElement("article");
            card.className = "card admin-case-card";

            const header = document.createElement("div");
            header.className = "admin-case-header";

            const title = document.createElement("h3");
            title.textContent = `${item.caseId} — ${item.patientName || (item.patient && item.patient.name) || "Unknown"}`;

            const badge = document.createElement("span");
            badge.className = "status-badge";
            badge.textContent = item.status;

            header.append(title, badge);

            const grid = document.createElement("div");
            grid.className = "admin-meta-grid";

            const fields = [
                ["Submission", item.submissionType === "public-no-login" ? "Public (No Login)" : (item.patientId || "Legacy Case")],
                ["Mobile", item.mobile || (item.patient && item.patient.mobile) || "N/A"],
                ["Age", item.age !== null && item.age !== undefined ? item.age : "Not provided"],
                ["Incident", `${item.biteDate} at ${item.biteTime}`],
                ["Bite Site", item.bodyLocation || "Not provided"],
                ["Snake Reference", `${item.snakeReference} (Ref only)`],
                ["Location", (item.location && item.location.address) || "Not provided"],
                ["GPS", (item.location && item.location.latitude !== null) ? `${item.location.latitude}, ${item.location.longitude}` : "Not captured"],
                ["Submitted At", item.createdAt]
            ];

            fields.forEach(([label, val]) => {
                const p = document.createElement("p");
                const strong = document.createElement("strong");
                strong.textContent = `${label}: `;
                p.append(strong, document.createTextNode(String(val)));
                grid.appendChild(p);
            });

            const signsP = document.createElement("p");
            const signsStrong = document.createElement("strong");
            signsStrong.textContent = "Danger Signs: ";
            signsP.append(
                signsStrong,
                document.createTextNode((item.dangerSigns && item.dangerSigns.length) ? item.dangerSigns.join(", ") : "None selected")
            );

            const notesP = document.createElement("p");
            const notesStrong = document.createElement("strong");
            notesStrong.textContent = "Notes: ";
            notesP.append(notesStrong, document.createTextNode(item.additionalNotes || "None"));

            card.append(header, grid, signsP, notesP);

            const photoFile = item.uploadedPhoto || item.photo;
            if (photoFile) {
                const photoWrap = document.createElement("div");
                const photoLabel = document.createElement("p");
                photoLabel.innerHTML = "<strong>Uploaded Patient Photograph (Authenticated Access):</strong>";
                const img = document.createElement("img");
                img.className = "admin-photo-thumb";
                img.src = "/api/admin/photos/" + encodeURIComponent(photoFile);
                img.alt = `Uploaded photograph for ${item.caseId}`;
                photoWrap.append(photoLabel, img);
                card.appendChild(photoWrap);
            }

            const controls = document.createElement("div");
            controls.className = "btn-row";

            const select = document.createElement("select");
            select.style.maxWidth = "220px";
            ["Submitted", "Under Review", "Reviewed", "Closed"].forEach(st => {
                const opt = document.createElement("option");
                opt.value = st;
                opt.textContent = st;
                if (item.status === st) opt.selected = true;
                select.appendChild(opt);
            });

            const updateBtn = document.createElement("button");
            updateBtn.type = "button";
            updateBtn.className = "btn";
            updateBtn.textContent = "Update Status";
            updateBtn.onclick = async () => {
                const res = await fetch("/api/admin/cases/" + encodeURIComponent(item.caseId), {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ status: select.value })
                });
                if (res.ok) {
                    badge.textContent = select.value;
                    setStatusMessage("adminMessage", `Updated ${item.caseId} to "${select.value}".`, "success");
                } else {
                    const errData = await res.json();
                    setStatusMessage("adminMessage", errData.error || "Failed to update status.", "error");
                }
            };

            controls.append(select, updateBtn);
            card.appendChild(controls);
            container.appendChild(card);
        });
    } catch (error) {
        setStatusMessage("adminMessage", error.message, "error");
    }
}

document.addEventListener("DOMContentLoaded", () => {
    loadSnakeGallery();
    checkAdminSession();
    updateIdentificationDistinction();
});
