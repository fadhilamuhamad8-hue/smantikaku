const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwbHr8J6e_h9DVXpBGW5acawto0ycLJq9UQuyN8xsV1DbRLnrL749-jT0mHB5kCaC4rlg/exec";

let alumniData = [];
let isEditMode = false;
let editId = null;

$(document).ready(function() {
    
    $("#mobileMenuBtn").click(function() {
        $("#navLinks").toggleClass("show");
    });


    $(".nav-item").click(function() {
        if ($(window).width() < 768) {
            $("#navLinks").removeClass("show"); 
        }
    });

    const sessionUser = localStorage.getItem("alumniUser");
    
    if (sessionUser) {
        $("#loginOverlay").hide();
        $("#mainApp").fadeIn();
        loadDataFromCloud(); 
    } else {
        $("#loginOverlay").show();
        $("#mainApp").hide();
    }


    $("#btnEvents").click(function() {
        showSection("#eventContainer");
        setActiveNav(this);
        loadEvents(); 
    });

   
    $("#formLogin").submit(function(e) {
        e.preventDefault();
        
        const btn = $(this).find("button");
        const msg = $("#loginMessage");
        
        btn.text("Memeriksa...").prop("disabled", true);
        msg.text("").removeClass("error success");

        const dataLogin = {
            nisn: $("#loginNisn").val(),
            password: $("#loginPass").val()
        };

        $.ajax({
            url: GOOGLE_SCRIPT_URL + "?action=login",
            type: "POST",
            data: JSON.stringify(dataLogin),
            success: function(response) {
                if (response.status === "success") {
                    msg.text("Login Berhasil! Mengalihkan...").css("color", "green");
                    localStorage.setItem("alumniUser", JSON.stringify(response.user));
                    setTimeout(() => {
                        $("#loginOverlay").fadeOut();
                        $("#mainApp").fadeIn();
                        loadDataFromCloud();
                    }, 1000);
                } else {
                    msg.text(response.message).css("color", "red");
                    btn.text("Masuk Sistem 🔐").prop("disabled", false);
                }
            },
            error: function() {
                msg.text("Gagal terhubung ke server.").css("color", "red");
                btn.text("Masuk Sistem 🔐").prop("disabled", false);
            }
        });
    });


    $("#btnLogout").click(function() {
        if(confirm("Apakah Anda yakin ingin keluar?")) {
            localStorage.removeItem("alumniUser");
            location.reload(); 
        }
    });


    $("#btnHome").click(function() {
        showSection("#landingPage");
        setActiveNav(this);
    });

    $("#tampilData, #btnMulai").click(function() {
        showSection("#tabelContainer");
        setActiveNav("#tampilData");
    });

    $("#tambahAlumni").click(function() {
        resetForm();
        showSection("#formContainer");
        setActiveNav("#tambahAlumni");
    });

    $("#batalTambah").click(function() {
        showSection("#tabelContainer");
        setActiveNav("#tampilData");
        resetForm();
    });

    $("#btnGuestbook").click(function() {
        showSection("#guestbookContainer");
        setActiveNav(this);
        loadGuestbook(); 
    });


    $("#btnEvents").click(function() {
        showSection("#eventContainer");
        setActiveNav(this);
        loadEvents(); 
    });


    $("#searchInput").on('keyup', function() {
        const query = $(this).val().toLowerCase();
        const filtered = alumniData.filter(alumni => 
            alumni.nama.toLowerCase().includes(query) || 
            alumni.nisn.toString().includes(query) ||
            alumni.universitas.toLowerCase().includes(query)
        );
        renderTable(filtered);
    });


    $("#formAlumni").submit(function(e) {
        e.preventDefault();
        
        const btn = $(this).find("button[type='submit']");
        const originalText = btn.text();
        btn.text("Sedang menyimpan...").prop("disabled", true);

        const formData = {
            id: isEditMode ? editId : Date.now(), 
            nama: $("#nama").val(),
            nisn: $("#nisn").val(),
            tanggalLahir: $("#tanggalLahir").val(), 
            jenisKelamin: $("#jenisKelamin").val(),
            angkatan: $("#angkatan").val(),
            email: $("#email").val(),
            universitas: $("#universitas").val(),
            alamat: $("#alamat").val()
        };

        const actionType = isEditMode ? "update" : "create";

        $.ajax({
            url: GOOGLE_SCRIPT_URL + "?action=" + actionType,
            type: "POST",
            data: JSON.stringify(formData),
            success: function(response) {
                showMessage("Berhasil tersimpan di Database Cloud!", "success");
                loadDataFromCloud(); 
                showSection("#tabelContainer");
                resetForm();
            },
            error: function(err) {
                showMessage("Gagal menyimpan. Cek koneksi internet.", "error");
            },
            complete: function() {
                btn.text(originalText).prop("disabled", false);
            }
        });
    });


    $("#formPesan").submit(function(e) {
        e.preventDefault();
        const btn = $(this).find("button");
        btn.text("Mengirim...").prop("disabled", true);

        const dataPesan = {
            nama: $("#gbNama").val(),
            angkatan: $("#gbAngkatan").val(),
            pesan: $("#gbPesan").val()
        };

        $.ajax({
            url: GOOGLE_SCRIPT_URL + "?action=kirim_pesan",
            type: "POST",
            data: JSON.stringify(dataPesan),
            success: function() {
                showMessage("Pesan terkirim!", "success");
                $("#formPesan")[0].reset();
                loadGuestbook(); 
            },
            complete: function() {
                btn.text("Kirim Salam 🚀").prop("disabled", false);
            }
        });
    });

}); 




function loadDataFromCloud() {
    $("#tbodyAlumni").html('<tr><td colspan="7" class="loading">Sedang mengambil data dari Google Sheet...</td></tr>');
    
    $.getJSON(GOOGLE_SCRIPT_URL, function(data) {
        alumniData = data; 
        updateStats();     
        renderTable(alumniData);
    }).fail(function() {
        $("#tbodyAlumni").html('<tr><td colspan="7" style="text-align:center; color:red;">Gagal mengambil data. Pastikan internet lancar.</td></tr>');
    });
}

function loadGuestbook() {
    $("#messageList").html('<p class="loading">Mengambil kabar terbaru...</p>');
    
    $.getJSON(GOOGLE_SCRIPT_URL + "?type=guestbook", function(data) {
        let html = '';
        if (data.length === 0) {
            html = '<div style="text-align:center; padding:20px; border-radius:8px; color:#666;">Belum ada pesan. Jadilah yang pertama menyapa!</div>';
        } else {
            data.forEach(msg => {
                const dateObj = new Date(msg.waktu);
                const dateStr = dateObj.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
                
                html += `
                <div class="message-card">
                    <div style="display:flex; justify-content:space-between; margin-bottom:5px;">
                        <strong style="color:#0056b3; font-size:16px;">
                            ${msg.nama} 
                            <span style="font-size:11px; color:white; background:#0056b3; padding:2px 6px; border-radius:4px; margin-left:5px;">${msg.angkatan}</span>
                        </strong>
                        <small style="color:#95a5a6;">${dateStr}</small>
                    </div>
                    <p style="color:#444; line-height:1.5; font-size:14px;">${msg.pesan}</p>
                </div>
                `;
            });
        }
        $("#messageList").html(html);
    });
}


   function loadEvents() {
    $("#eventGrid").html('<p class="loading">Memuat info terbaru...</p>');
    
    $.getJSON(GOOGLE_SCRIPT_URL + "?type=events", function(data) {
        let html = '';
        
        if (data.length === 0) {
            html = '<div style="grid-column: 1/-1; text-align:center; padding:40px; background:white; border-radius:10px; color:#666;">Belum ada info loker atau event terbaru.</div>';
        } else {
            data.forEach(item => {
                
                let kategori = item.kategori || 'Info';
                let badgeClass = (kategori.toLowerCase().includes('loker')) ? 'badge-loker' : 'badge-event';
                
                
                let dateStr = "-";
                if(item.tanggal) {
                    const d = new Date(item.tanggal);
                    dateStr = d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
                }

                
                let tombolDetail = "";
                let linkData = item.link ? String(item.link).trim() : "";

                if (linkData.startsWith("http")) {
                    
                    tombolDetail = `<a href="${linkData}" target="_blank" class="btn-detail">Lihat Detail ➔</a>`;
                } else if (linkData.includes("@")) {
                    
                    tombolDetail = `<a href="mailto:${linkData}" class="btn-detail" style="background:#28a745;">📧 Kirim Email</a>`;
                } else {
                    
                    tombolDetail = `<span style="font-size:12px; color:#aaa;">Info Internal</span>`;
                }

                html += `
                <div class="event-card">
                    <div class="card-header">
                        <span class="badge ${badgeClass}">${kategori}</span>
                        <small style="color:#888;">📅 ${dateStr}</small>
                    </div>
                    <div class="card-body">
                        <h3>${item.judul}</h3>
                        <p>${item.deskripsi}</p>
                    </div>
                    <div class="card-footer">
                        ${tombolDetail}
                    </div>
                </div>
                `;
            });
        }
        $("#eventGrid").html(html);
    });
}
function renderTable(data) {
    let html = '';
    if (data.length === 0) {
        html = '<tr><td colspan="7" style="text-align:center; padding:20px;">Data kosong atau tidak ditemukan.</td></tr>';
    } else {
        data.forEach(alumni => {
            html += `
                <tr>
                    <td><strong>${alumni.nama}</strong></td>
                    <td>${alumni.nisn}</td>
                    <td>${alumni.angkatan}</td>
                    <td>${alumni.jenisKelamin}</td> 
                    <td>${alumni.universitas}</td>
                    <td>${alumni.alamat}</td>
                    <td>
                        <button class="action-btn edit-btn" onclick="editAlumni(${alumni.id})">✏️</button>
                        <button class="action-btn delete-btn" onclick="deleteAlumni(${alumni.id})">🗑️</button>
                    </td>
                </tr>
            `;
        });
    }
    $("#tbodyAlumni").html(html);
}

window.editAlumni = function(id) {
    const data = alumniData.find(item => item.id == id);
    if (data) {
        $("#nama").val(data.nama);
        $("#nisn").val(data.nisn);
        $("#jenisKelamin").val(data.jenisKelamin);
        $("#angkatan").val(data.angkatan);
        $("#email").val(data.email);
        $("#universitas").val(data.universitas);
        $("#alamat").val(data.alamat);

        isEditMode = true;
        editId = id;
        
        $("#formTitle").text("Edit Data Alumni");
        $("#formAlumni button[type='submit']").text("Update Data");
        
        showSection("#formContainer");
    }
};

window.deleteAlumni = function(id) {
    if (confirm('Yakin ingin menghapus data ini?')) {
        showMessage("Sedang menghapus...", "success");
        
        $.ajax({
            url: GOOGLE_SCRIPT_URL + "?action=delete",
            type: "POST",
            data: JSON.stringify({ id: id }),
            success: function(response) {
                loadDataFromCloud(); 
                showMessage("Data berhasil dihapus.", "error");
            },
            error: function(err) {
                showMessage("Gagal menghapus data.", "error");
            }
        });
    }
};

function showSection(sectionId) {
    $(".section-view").hide(); 
    $(sectionId).fadeIn(300);  
}

function setActiveNav(element) {
    $(".nav-item").removeClass("active"); 
    if (typeof element === 'string') {
        $(element).addClass("active");
    } else {
        $(element).addClass("active");
    }
}

function updateStats() {
    $("#totalAlumniBadge").text(alumniData.length);
}

function resetForm() {
    $("#formAlumni")[0].reset();
    isEditMode = false;
    editId = null;
    $("#formTitle").text("Form Registrasi Alumni");
    $("#formAlumni button[type='submit']").text("Simpan Data");
}

function showMessage(text, type) {
    $(".success, .error").remove();
    const color = type === 'success' ? '#155724' : '#721c24';
    const bg = type === 'success' ? '#d4edda' : '#f8d7da';
    
    const msg = $(`<div class="${type}" style="padding:15px; margin-bottom:20px; border-radius:5px; background:${bg}; color:${color}; border:1px solid ${color};">${text}</div>`);
    
    if($("#tabelContainer").is(":visible")) {
        $("#tabelContainer").prepend(msg);
    } else if($("#formContainer").is(":visible")) {
        $("#formContainer").prepend(msg);
    } else {
        $("main").prepend(msg);
    }
    
    msg.hide().fadeIn(500);
    setTimeout(() => msg.fadeOut(1000, () => msg.remove()), 3000);
}