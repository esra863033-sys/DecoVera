const SUPABASE_URL = 'https://oijbnjhltgeokndqnykn.supabase.co';
const SUPABASE_KEY = 'sb_publishable_gxVlJHTQHZQASqMpNhR0nA_TpTaDsTV'; // Başında veya sonunda boşluk olmadığından emin ol
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const categories = ["TV Ünitesi", "Çıtalama", "Mutfak", "Dresuar Ayna", "Kahve Köşesi", "Çıtalama Ayna"];

document.addEventListener('DOMContentLoaded', () => {
    initSite();
    loadFromCloud();
});

function initSite() {
    const box = document.getElementById('dynamic-filters');
    box.innerHTML = `<button class="filter-btn active" onclick="filterGallery('all')">Hepsi</button>` + 
        categories.map(c => `<button class="filter-btn" onclick="filterGallery('${c}')">${c}</button>`).join('');
    document.getElementById('projCatSelect').innerHTML = categories.map(c => `<option value="${c}">${c}</option>`).join('');
}

async function uploadToCloud() {
    const file = document.getElementById('fileInput').files[0];
    const title = document.getElementById('projTitle').value;
    const desc = document.getElementById('projDesc').value;
    const cat = document.getElementById('projCatSelect').value;
    const btn = document.getElementById('uploadBtn');

    if (!file || !title) return alert("Dosya ve başlık seçin!");
    btn.innerText = "Yükleniyor..."; btn.disabled = true;

    try {
        const fileName = `${Date.now()}-${file.name}`;
        const { error: upErr } = await supabaseClient.storage.from('proje-medya').upload(fileName, file);
        if (upErr) throw upErr;

        const { data: urlData } = supabaseClient.storage.from('proje-medya').getPublicUrl(fileName);
        const { error: dbErr } = await supabaseClient.from('projects').insert([{ 
            title, category: cat, description: desc, media_url: urlData.publicUrl,
            type: file.type.includes('video') ? 'video' : 'image'
        }]);

        if (dbErr) throw dbErr;
        alert("Başarıyla yüklendi!"); location.reload();
    } catch (err) { alert("Hata: " + err.message); btn.innerText = "Yayına Al"; btn.disabled = false; }
}

async function loadFromCloud() {
    const { data, error } = await supabaseClient.from('projects').select('*').order('created_at', { ascending: false });
    if (!error) renderGallery(data);
}

function renderGallery(list) {
    const gallery = document.getElementById('main-gallery');
    gallery.innerHTML = list.length === 0 ? '<p style="text-align:center; width:100%;">Henüz proje yok.</p>' : '';
    list.forEach(p => {
        let media = p.type === 'video' ? `<video src="${p.media_url}" autoplay loop muted playsinline></video>` : `<img src="${p.media_url}">`;
        gallery.innerHTML += `<div class="portfolio-item">${media}<div class="overlay"><h3>${p.title}</h3><p>${p.description}</p></div></div>`;
    });
}

function adminLogin() {
    if (document.getElementById('adminPass').value === "1234") {
        document.getElementById('loginSection').style.display = 'none';
        document.getElementById('adminPanel').style.display = 'block';
        fetchAdminList();
    } else { alert("Şifre Hatalı!"); }
}

async function fetchAdminList() {
    const { data } = await supabaseClient.from('projects').select('id, title');
    document.getElementById('manageList').innerHTML = data.map(p => `<div style="display:flex; justify-content:space-between; margin-top:10px;"><span>${p.title}</span><button onclick="deleteProj(${p.id})" style="color:red; background:none; border:none; cursor:pointer;">Sil</button></div>`).join('');
}

async function deleteProj(id) {
    if(confirm("Silinsin mi?")) { await supabaseClient.from('projects').delete().eq('id', id); location.reload(); }
}

function toggleAdminModal() {
    const m = document.getElementById('adminModal');
    m.style.display = (m.style.display === 'block') ? 'none' : 'block';
}

async function filterGallery(cat) {
    const { data } = await supabaseClient.from('projects').select('*');
    renderGallery(cat === 'all' ? data : data.filter(p => p.category === cat));
}
