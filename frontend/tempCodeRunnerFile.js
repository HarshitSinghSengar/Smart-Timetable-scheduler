// Utility: show Bootstrap alert
function showAlert(msg, type="info"){
  let color = type === "danger" ? "bg-red-100 text-red-700 border-red-400" : type === "success" ? "bg-green-100 text-green-700 border-green-400" : type === "warning" ? "bg-yellow-100 text-yellow-700 border-yellow-400" : "bg-blue-100 text-blue-700 border-blue-400";
  let alertDiv = document.createElement("div");
  alertDiv.className = `fixed top-4 left-1/2 transform -translate-x-1/2 px-6 py-3 border rounded shadow-lg z-50 ${color}`;
  alertDiv.innerHTML = `${msg}`;
  document.body.appendChild(alertDiv);
  setTimeout(()=>{ alertDiv.remove(); }, 4000);
}
const API = "http://localhost:3000/api";
let token = null;

async function api(path, method='GET', body){
  const headers = { 'Content-Type': 'application/json' };
  if(token) headers['Authorization'] = 'Bearer ' + token;
  const res = await fetch(API + path, { method, headers, body: body? JSON.stringify(body): undefined });
  return res.json();
}

// Hide all main pages until login
function showOnlyAuth() {
  document.getElementById("auth").style.display = "block";
  document.getElementById("adminPage").style.display = "none";
  document.getElementById("schedulerPage").style.display = "none";
  document.getElementById("app").style.display = "none";
}
showOnlyAuth();

document.getElementById("loginBtn").addEventListener("click", async ()=>{
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;
  const r = await api("/auth/login","POST",{ email, password });
  if(r.token){
    token = r.token;
    document.getElementById("auth").style.display = "none";
    document.getElementById("app").style.display = "flex";
    if(r.user && r.user.role === "admin"){
      document.getElementById("adminPage").style.display = "block";
      document.getElementById("schedulerPage").style.display = "none";
    } else {
      document.getElementById("schedulerPage").style.display = "block";
      document.getElementById("adminPage").style.display = "none";
    }
  }
  else {
  showAlert("Login failed. Please check your email and password.", "danger");
    showOnlyAuth();
  }
});

// Navigation functionality
document.querySelectorAll('.navBtn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    const target = e.target.dataset.target;
    // Hide all pages
    document.getElementById("adminPage").style.display = "none";
    document.getElementById("schedulerPage").style.display = "none";
    // Show target page
    document.getElementById(target).style.display = "block";
  });
});

// Logout functionality
document.getElementById("logoutBtn").addEventListener("click", () => {
  token = null;
  showOnlyAuth();
  showAlert("Logged out successfully", "success");
});

// Scheduler Page functionality
const schedulerPage = document.getElementById("schedulerPage");
const runBtn = document.getElementById("run");
const resultsDiv = document.getElementById("results");
const departmentSelect = document.getElementById("department");

// Load departments when scheduler page is shown
async function loadDepartments() {
  try {
    const res = await api("/data/departments");
    if (res.departments && res.departments.length) {
      departmentSelect.innerHTML = '<option value="">Select Department</option>' + 
        res.departments.map(dept => `<option value="${dept}">${dept}</option>`).join('');
    }
  } catch (e) {
    console.error("Failed to load departments:", e);
  }
}

// Load departments when scheduler page becomes visible
const observer = new MutationObserver((mutations) => {
  mutations.forEach((mutation) => {
    if (mutation.type === 'attributes' && mutation.attributeName === 'style') {
      if (schedulerPage.style.display !== 'none') {
        loadDepartments();
      }
    }
  });
});
observer.observe(schedulerPage, { attributes: true, attributeFilter: ['style'] });

runBtn.addEventListener("click", async () => {
  const department = document.getElementById("department").value;
  const shift = document.getElementById("shift").value;
  const candidates = parseInt(document.getElementById("candidates").value || "3", 10);
  
  if (!department) {
    showAlert("Please select a department", "warning");
    return;
  }
  
  resultsDiv.innerHTML = "<em>Loading...</em>";
  try {
    const res = await api("/schedule/run", "POST", { department, shift, candidates });
    if (res.ok && Array.isArray(res.results) && res.results.length) {
      showResults(res.results);
    } else if (res.error) {
  resultsDiv.innerHTML = `<div class='px-4 py-2 bg-red-100 text-red-700 border border-red-400 rounded mb-2'>Error: ${res.error}</div>`;
    } else {
  resultsDiv.innerHTML = `<div class='px-4 py-2 bg-yellow-100 text-yellow-700 border border-yellow-400 rounded mb-2'>No timetable could be generated. Please check that you have added batches, classrooms, subjects, and faculty.</div>`;
    }
  } catch (e) {
  resultsDiv.innerHTML = `<div class='px-4 py-2 bg-red-100 text-red-700 border border-red-400 rounded mb-2'>Scheduler error: ${e.message || e}</div>`;
  }
});

// Export timetable to CSV
const exportBtn = document.getElementById("exportBtn");
if(exportBtn){
  exportBtn.addEventListener("click", () => {
    const results = window.latestResults || [];
    if (!results.length) {
  showAlert("No timetable to export!", "warning");
      return;
    }
    let csv = "Batch,Day,Slot,Subject Code,Subject Name,Faculty Name,Room\n";
    results.forEach(rt => {
      const batch = rt.name;
      Object.entries(rt.structure).forEach(([day, slots]) => {
        Object.entries(slots).forEach(([slot, arr]) => {
          arr.forEach(entry => {
            const subjectName = entry.subjectName || entry.subjectTitle || "";
            const facultyName = entry.facultyName || entry.facultyAbbr || "";
            csv += `${batch},${day},${slot},${entry.subjectCode},"${subjectName}","${facultyName}",${entry.roomId}\n`;
          });
        });
      });
    });
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "timetable.csv";
    a.click();
    URL.revokeObjectURL(url);
  });
}

// function to download excel by timetable id
async function downloadTimetableExcel(id){
  if(!id){ alert("No timetable selected"); return; }
  const resp = await fetch(`${API}/schedule/export/${id}`, {
    method: "GET",
    headers: { Authorization: 'Bearer ' + token }
  });
  if(!resp.ok){ const err = await resp.json().catch(()=>null); alert("Export failed: " + (err && err.error ? err.error : resp.status)); return; }
  const blob = await resp.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `timetable-${id}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// showResults - modified to include an Export button per result
function showResults(results){
  window.latestResults = results;
  const out = document.getElementById("results");
  out.innerHTML = "";
  if(!results || !results.length){ out.innerHTML = "<em>No schedules generated</em>"; return; }
  results.forEach(rt=>{
    const div = document.createElement("div");
    div.className = "timetable mb-4";
    div.innerHTML = `<div class='tt-title mb-2 flex items-center gap-2'><strong class='text-lg text-blue-700'>${rt.name}</strong> <span class='text-sm text-gray-500'>Score: ${rt.score?rt.score.toFixed(2):'N/A'}</span>
      <button data-id="${rt.id}" class="export-btn px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600 text-sm ml-2">Export Excel</button>
      </div>`;
    const structure = rt.structure || {};
    const table = document.createElement("table");
  table.className = "min-w-full border border-gray-200 rounded-lg text-sm";
    const thead = document.createElement("thead");
  thead.innerHTML = `<tr class='bg-gray-100'><th class='px-4 py-2 border-b text-left font-semibold text-gray-700'>Day</th>${Object.keys(structure[Object.keys(structure)[0]]||{}).map(slot=>`<th class='px-4 py-2 border-b text-left font-semibold text-gray-700'>Slot ${slot}</th>`).join("")}</tr>`;
    table.appendChild(thead);
    const tbody = document.createElement("tbody");
    for(const day of Object.keys(structure)){
      const row = document.createElement("tr");
      const cellDay = document.createElement("td");
      cellDay.innerHTML = `<strong class='text-blue-700'>${day}</strong>`;
      row.appendChild(cellDay);
      for(const slot of Object.keys(structure[day])){
        const cellSlot = document.createElement("td");
        const arr = structure[day][slot];
        cellSlot.innerHTML = arr.map(a=>{
          const subjectName = a.subjectName || a.subjectTitle || "";
          const facultyName = a.facultyName || a.facultyAbbr || "";
          return `<span class='inline-block bg-blue-100 text-blue-700 px-2 py-1 rounded mb-1'>${a.batchName} - ${a.subjectAbbr || a.subjectCode}${subjectName ? ' - ' + subjectName : ''} (${a.roomId}) ${facultyName ? '- ' + facultyName : ''}</span>`;
        }).join("<br/>");
        row.appendChild(cellSlot);
      }
      tbody.appendChild(row);
    }
    table.appendChild(tbody);
    div.appendChild(table);
    out.appendChild(div);
  });

  // attach export handlers
  document.querySelectorAll(".export-btn").forEach(btn => {
    btn.onclick = (e) => {
      const id = e.currentTarget.dataset.id;
      downloadTimetableExcel(id);
    };
  });
}

// Admin Panel functionality
const adminPage = document.getElementById("adminPage");
const addUserBtn = document.getElementById("addUserBtn");
const userList = document.getElementById("userList");

// Create and show Add User form
addUserBtn.addEventListener("click", () => {
  if(document.getElementById("addUserForm")) return;
  const form = document.createElement("form");
  form.id = "addUserForm";
  form.innerHTML = `
    <div class='mb-2'><input name="name" placeholder="Name" required class="w-full px-3 py-2 border rounded focus:outline-none focus:ring" /></div>
    <div class='mb-2'><input name="email" placeholder="Email" required class="w-full px-3 py-2 border rounded focus:outline-none focus:ring" /></div>
    <div class='mb-2'><input name="password" placeholder="Password" type="password" required class="w-full px-3 py-2 border rounded focus:outline-none focus:ring" /></div>
    <div class='mb-2'><select name="role" class="w-full px-3 py-2 border rounded focus:outline-none focus:ring">
      <option value="admin">Admin</option>
      <option value="dept-admin">Dept Admin</option>
      <option value="scheduler">Scheduler</option>
    </select></div>
    <div class='mb-2'><input name="department" placeholder="Department" required class="w-full px-3 py-2 border rounded focus:outline-none focus:ring" /></div>
    <div class='flex gap-2'><button type="submit" class="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600">Create User</button>
    <button type="button" id="cancelAddUser" class="px-4 py-2 bg-gray-300 text-gray-700 rounded hover:bg-gray-400">Cancel</button></div>
  `;
  userList.prepend(form);

  // Cancel button
  form.querySelector("#cancelAddUser").onclick = () => form.remove();

  // Submit handler
  form.onsubmit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    // Email validation
    const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
    if(!emailPattern.test(data.email)){
      alert("Please enter a valid email address.");
      return;
    }
    // Password validation: min 8 chars, at least one special character
    const passwordPattern = /^(?=.*[!@#$%^&*()_+\-=[\]{};':\"\\|,.<>/?]).{8,}$/;
    if(!passwordPattern.test(data.password)){
      alert("Password must be at least 8 characters and contain at least one special character.");
      return;
    }
    const res = await api("/auth/register", "POST", data);
    if(res.error){
      alert("Error: " + res.error);
    } else {
      alert("User created!");
      form.remove();
      loadUsers();
    }
  };
});

// Load and display users
async function loadUsers(){
  // You need a backend endpoint to list users, e.g. /api/data/users
  const res = await api("/data/users");
  if(res.error){
    userList.innerHTML = `<div style='color:red'>${res.error}</div>`;
    return;
  }
  userList.innerHTML = `<h3 class='text-lg font-semibold mb-2'>Users</h3>` + res.users.map(u => `
    <div class="user-card mb-1 p-2 bg-gray-100 rounded flex items-center justify-between">
      <span><strong class='text-blue-700'>${u.name}</strong> <span class='text-gray-600'>(${u.email})</span> - <span class='text-sm'>${u.role} [${u.department}]</span></span>
    </div>
  `).join("");
}

// Load users when admin page is shown
if(adminPage && adminPage.style.display !== "none"){
  loadUsers();
}

// Admin Panel: Add Subject, Faculty, Classroom, Batch
const adminPanel = document.getElementById("adminPage");
if(adminPanel){
  // Add Subject Form
  const addSubjectForm = document.createElement("form");
  addSubjectForm.innerHTML = `
    <h3 class='text-lg font-semibold mb-2'>Add Subject</h3>
    <div class='mb-2'><input name="code" placeholder="Code" required class="w-full px-3 py-2 border rounded focus:outline-none focus:ring" /></div>
    <div class='mb-2'><input name="title" placeholder="Title" required class="w-full px-3 py-2 border rounded focus:outline-none focus:ring" /></div>
    <div class='mb-2'><input name="department" placeholder="Department" required class="w-full px-3 py-2 border rounded focus:outline-none focus:ring" /></div>
    <div class='mb-2'><label class='inline-flex items-center gap-2'>Lab: <input name="isLab" type="checkbox" class="form-checkbox" /></label></div>
    <div class='mb-2'><input name="teachingLoadPerWeek" type="number" placeholder="Teaching Load" required class="w-full px-3 py-2 border rounded focus:outline-none focus:ring" /></div>
    <button type="submit" class="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">Add Subject</button>
  `;
  addSubjectForm.onsubmit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(addSubjectForm));
    data.isLab = !!data.isLab;
    const res = await api("/data/subjects", "POST", data);
    if(res.error) {
      alert(res.error);
    } else {
      alert("Subject added!");
      addSubjectForm.reset();
      document.getElementById("adminPage").style.display = "none";
      document.getElementById("schedulerPage").style.display = "block";
    }
  };
  adminPanel.appendChild(addSubjectForm);

  // Add Faculty Form
  const addFacultyForm = document.createElement("form");
  addFacultyForm.innerHTML = `
    <h3 class='text-lg font-semibold mb-2'>Add Faculty</h3>
    <div class='mb-2'><input name="name" placeholder="Name" required class="w-full px-3 py-2 border rounded focus:outline-none focus:ring" /></div>
    <div class='mb-2'><input name="email" placeholder="Email" required class="w-full px-3 py-2 border rounded focus:outline-none focus:ring" /></div>
    <div class='mb-2'><input name="department" placeholder="Department" required class="w-full px-3 py-2 border rounded focus:outline-none focus:ring" /></div>
    <div class='mb-2'><input name="maxLoadPerWeek" type="number" placeholder="Max Load" required class="w-full px-3 py-2 border rounded focus:outline-none focus:ring" /></div>
    <button type="submit" class="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">Add Faculty</button>
  `;
  addFacultyForm.onsubmit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(addFacultyForm));
    const res = await api("/data/faculty", "POST", data);
    if(res.error) {
      alert(res.error);
    } else {
      alert("Faculty added!");
      addFacultyForm.reset();
      document.getElementById("adminPage").style.display = "none";
      document.getElementById("schedulerPage").style.display = "block";
    }
  };
  adminPanel.appendChild(addFacultyForm);

  // Add Classroom Form
  const addClassroomForm = document.createElement("form");
  addClassroomForm.innerHTML = `
    <h3 class='text-lg font-semibold mb-2'>Add Classroom</h3>
    <div class='mb-2'><input name="code" placeholder="Code" required class="w-full px-3 py-2 border rounded focus:outline-none focus:ring" /></div>
    <div class='mb-2'><input name="capacity" type="number" placeholder="Capacity" required class="w-full px-3 py-2 border rounded focus:outline-none focus:ring" /></div>
    <div class='mb-2'><label class='inline-flex items-center gap-2'>Lab: <input name="isLab" type="checkbox" class="form-checkbox" /></label></div>
    <div class='mb-2'><input name="department" placeholder="Department" required class="w-full px-3 py-2 border rounded focus:outline-none focus:ring" /></div>
    <div class='mb-2'><input name="shift" placeholder="Shift" required class="w-full px-3 py-2 border rounded focus:outline-none focus:ring" /></div>
    <button type="submit" class="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">Add Classroom</button>
  `;
  addClassroomForm.onsubmit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(addClassroomForm));
    data.isLab = !!data.isLab;
    const res = await api("/data/classrooms", "POST", data);
    if(res.error) {
      alert(res.error);
    } else {
      alert("Classroom added!");
      addClassroomForm.reset();
      document.getElementById("adminPage").style.display = "none";
      document.getElementById("schedulerPage").style.display = "block";
    }
  };
  adminPanel.appendChild(addClassroomForm);

  // Add Batch Form
  const addBatchForm = document.createElement("form");
  addBatchForm.innerHTML = `
    <h3 class='text-lg font-semibold mb-2'>Add Batch</h3>
    <div class='mb-2'><input name="name" placeholder="Name" required class="w-full px-3 py-2 border rounded focus:outline-none focus:ring" /></div>
    <div class='mb-2'><input name="program" placeholder="Program" required class="w-full px-3 py-2 border rounded focus:outline-none focus:ring" /></div>
    <div class='mb-2'><input name="department" placeholder="Department" required class="w-full px-3 py-2 border rounded focus:outline-none focus:ring" /></div>
    <div class='mb-2'><input name="semester" type="number" placeholder="Semester" required class="w-full px-3 py-2 border rounded focus:outline-none focus:ring" /></div>
    <div class='mb-2'><input name="size" type="number" placeholder="Size" required class="w-full px-3 py-2 border rounded focus:outline-none focus:ring" /></div>
    <div class='mb-2'><input name="shift" placeholder="Shift" required class="w-full px-3 py-2 border rounded focus:outline-none focus:ring" /></div>
    <div class='mb-2'><textarea name="subjects" placeholder='Subjects (JSON array: [{"subjectCode":"CSE101","facultyId":null,"requiredSlots":4}])' required class="w-full px-3 py-2 border rounded focus:outline-none focus:ring"></textarea></div>
    <button type="submit" class="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">Add Batch</button>
  `;
  addBatchForm.onsubmit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(addBatchForm));
    try {
      data.subjects = JSON.parse(data.subjects);
    } catch {
      alert("Invalid subjects JSON");
      return;
    }
    const res = await api("/data/batches", "POST", data);
    if(res.error) {
      alert(res.error);
    } else {
      alert("Batch added!");
      addBatchForm.reset();
      // Optionally, show the scheduler page or reload batch list
      document.getElementById("adminPage").style.display = "none";
      document.getElementById("schedulerPage").style.display = "block";
    }
  };
  adminPanel.appendChild(addBatchForm);

  // Admin Panel: List and Delete Entities
  async function listEntities(){
    // Subjects
    const subRes = await api("/data/subjects");
    if(subRes.subjects){
      const subList = document.createElement("div");
      subList.innerHTML = `<h3>Subjects</h3>` + subRes.subjects.map(s => `
        <div>${s.code} - ${s.title} (${s.department}) <button data-id="${s.id}" class="del-sub">Delete</button></div>
      `).join("");
      adminPanel.appendChild(subList);
      subList.querySelectorAll(".del-sub").forEach(btn => {
        btn.onclick = async () => {
          await api(`/data/subjects/${btn.dataset.id}`, "DELETE");
          subList.remove();
          listEntities();
        };
      });
    }
    // Faculty
    const facRes = await api("/data/faculty");
    if(facRes.faculty){
      const facList = document.createElement("div");
      facList.innerHTML = `<h3>Faculty</h3>` + facRes.faculty.map(f => `
        <div>${f.name} (${f.email}, ${f.department}) <button data-id="${f.id}" class="del-fac">Delete</button></div>
      `).join("");
      adminPanel.appendChild(facList);
      facList.querySelectorAll(".del-fac").forEach(btn => {
        btn.onclick = async () => {
          await api(`/data/faculty/${btn.dataset.id}`, "DELETE");
          facList.remove();
          listEntities();
        };
      });
    }
    // Classrooms
    const roomRes = await api("/data/classrooms");
    if(roomRes.classrooms){
      const roomList = document.createElement("div");
      roomList.innerHTML = `<h3>Classrooms</h3>` + roomRes.classrooms.map(r => `
        <div>${r.code} (${r.capacity}, ${r.department}, ${r.shift}) <button data-id="${r.id}" class="del-room">Delete</button></div>
      `).join("");
      adminPanel.appendChild(roomList);
      roomList.querySelectorAll(".del-room").forEach(btn => {
        btn.onclick = async () => {
          await api(`/data/classrooms/${btn.dataset.id}`, "DELETE");
          roomList.remove();
          listEntities();
        };
      });
    }
    // Batches
    const batchRes = await api("/data/batches");
    if(batchRes.batches){
      const batchList = document.createElement("div");
      batchList.innerHTML = `<h3>Batches</h3>` + batchRes.batches.map(b => `
        <div>${b.name} (${b.program}, ${b.department}, ${b.shift}) <button data-id="${b.id}" class="del-batch">Delete</button></div>
      `).join("");
      adminPanel.appendChild(batchList);
      batchList.querySelectorAll(".del-batch").forEach(btn => {
        btn.onclick = async () => {
          await api(`/data/batches/${btn.dataset.id}`, "DELETE");
          batchList.remove();
          listEntities();
        };
      });
    }
  }
  listEntities();
}
