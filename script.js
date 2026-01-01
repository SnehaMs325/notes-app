(() => {
  // DOM elements
  const addNoteBtn = document.getElementById('addNoteBtn');
  const addNoteModal = document.getElementById('addNoteModal');
  const closeModalBtn = document.getElementById('closeModalBtn');
  const noteForm = document.getElementById('noteForm');
  const notesContainer = document.getElementById('notesContainer');
  const emptyState = document.getElementById('emptyState');
  const searchInput = document.getElementById('searchInput');
  const filterSelect = document.getElementById('filterSelect');

  const confirmModal = document.getElementById('confirmModal');
  const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
  const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');

  const noteTitleInput = document.getElementById('noteTitle');
  const noteContentInput = document.getElementById('noteContent');

  let notes = [];
  let editingId = null;
  let idPendingDelete = null;

  const STORAGE_KEY = 'mynotes-notes-v1';

  /* ---------- localStorage helpers ---------- */
  function loadNotesFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      notes = raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error('Failed to load notes:', e);
      notes = [];
    }
  }

  function saveNotesToStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    } catch (e) {
      console.error('Failed to save notes:', e);
    }
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2,7);
  }

  function getSelectedTag() {
    const checked = noteForm.querySelector('input[name="noteTag"]:checked');
    return checked ? checked.value : 'personal';
  }

  function renderNotes() {
    const q = searchInput.value.trim().toLowerCase();
    const filter = filterSelect.value;

    const filtered = notes.filter(n => {
      if (filter !== 'all' && n.tag !== filter) return false;
      if (q) {
        return (n.title && n.title.toLowerCase().includes(q)) ||
               (n.content && n.content.toLowerCase().includes(q));
      }
      return true;
    });

    notesContainer.innerHTML = '';

    if (filtered.length === 0) {
      emptyState.style.display = 'block';
    } else {
      emptyState.style.display = 'none';
    }

    filtered.forEach(n => {
      const card = document.createElement('article');
      card.className = 'note-card';
      card.dataset.id = n.id;

      const top = document.createElement('div');
      top.className = 'note-top';

      const title = document.createElement('h4');
      title.className = 'note-title';
      title.textContent = n.title || 'Untitled';

      const tag = document.createElement('span');
      tag.className = `note-tag tag-${n.tag}`;
      tag.innerHTML = `<i class="fa-solid fa-tag" style="opacity:.85"></i> ${capitalize(n.tag)}`;

      top.appendChild(title);
      top.appendChild(tag);

      const content = document.createElement('div');
      content.className = 'note-content';
      content.textContent = n.content || '';

      const actions = document.createElement('div');
      actions.className = 'note-actions';

      const editBtn = document.createElement('button');
      editBtn.className = 'icon-btn';
      editBtn.title = 'Edit';
      editBtn.innerHTML = `<i class="fa-solid fa-pen-to-square"></i>`;
      editBtn.addEventListener('click', () => openEditNote(n.id));

      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'icon-btn';
      deleteBtn.title = 'Delete';
      deleteBtn.innerHTML = `<i class="fa-solid fa-trash"></i>`;
      deleteBtn.addEventListener('click', () => openConfirmDelete(n.id));

      actions.appendChild(editBtn);
      actions.appendChild(deleteBtn);

      card.appendChild(top);
      card.appendChild(content);
      card.appendChild(actions);

      notesContainer.appendChild(card);
    });
  }

  function openAddModal() {
    editingId = null;
    noteForm.reset();
    const defaultRadio = noteForm.querySelector('input[name="noteTag"][value="personal"]');
    if (defaultRadio) defaultRadio.checked = true;
    addNoteModal.classList.add('show');
  }

  function closeAddModal() {
    addNoteModal.classList.remove('show');
  }

  function openEditNote(id) {
    const note = notes.find(x => x.id === id);
    if (!note) return;
    editingId = id;
    noteTitleInput.value = note.title || '';
    noteContentInput.value = note.content || '';
    const radio = noteForm.querySelector(`input[name="noteTag"][value="${note.tag}"]`);
    if (radio) radio.checked = true;
    addNoteModal.classList.add('show');
  }

  function openConfirmDelete(id) {
    idPendingDelete = id;
    confirmModal.classList.add('show');
  }

  function closeConfirmDelete() {
    idPendingDelete = null;
    confirmModal.classList.remove('show');
  }

  function capitalize(s='') {
    if (!s) return '';
    return s[0].toUpperCase() + s.slice(1);
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    const title = noteTitleInput.value.trim();
    const content = noteContentInput.value.trim();
    const tag = getSelectedTag();

    if (!title && !content) {
      alert('Please add a title or some content for the note.');
      return;
    }

    if (editingId) {
      const idx = notes.findIndex(n => n.id === editingId);
      if (idx !== -1) {
        notes[idx].title = title;
        notes[idx].content = content;
        notes[idx].tag = tag;
        notes[idx].updatedAt = Date.now();
      }
    } else {
      const newNote = {
        id: uid(),
        title,
        content,
        tag,
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      notes.unshift(newNote);
    }

    saveNotesToStorage();
    renderNotes();
    closeAddModal();
    noteForm.reset();
    editingId = null;
  }

  function confirmDelete() {
    if (!idPendingDelete) return;
    notes = notes.filter(n => n.id !== idPendingDelete);
    saveNotesToStorage();
    renderNotes();
    closeConfirmDelete();
  }

  /* ---------- events ---------- */
  addNoteBtn.addEventListener('click', openAddModal);
  closeModalBtn.addEventListener('click', closeAddModal);

  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        overlay.classList.remove('show');
        if (overlay.id === 'confirmModal') idPendingDelete = null;
      }
    });
  });

  noteForm.addEventListener('submit', handleFormSubmit);
  cancelDeleteBtn.addEventListener('click', (e) => { e.preventDefault(); closeConfirmDelete(); });
  confirmDeleteBtn.addEventListener('click', (e) => { e.preventDefault(); confirmDelete(); });

  searchInput.addEventListener('input', () => renderNotes());
  filterSelect.addEventListener('change', () => renderNotes());

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-overlay.show').forEach(m => m.classList.remove('show'));
      idPendingDelete = null;
      editingId = null;
    }
  });

  /* ---------- THEME TOGGLE ---------- */
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const savedTheme = localStorage.getItem('mynotes-theme');
  if (savedTheme) document.body.classList.toggle('light-mode', savedTheme === 'light');
  updateThemeIcon();

  themeToggleBtn.addEventListener('click', () => {
      const isLight = document.body.classList.toggle('light-mode');
      localStorage.setItem('mynotes-theme', isLight ? 'light' : 'dark');
      updateThemeIcon();
  });

  function updateThemeIcon() {
      if (document.body.classList.contains('light-mode')) {
          themeToggleBtn.innerHTML = '<i class="fas fa-sun"></i>';
      } else {
          themeToggleBtn.innerHTML = '<i class="fas fa-moon"></i>';
      }
  }

  /* ---------- init ---------- */
  function init(){
    loadNotesFromStorage();
    renderNotes();
  }

  init();

})();
