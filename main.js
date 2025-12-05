// Simple Todo app using localStorage
(function () {
  const STORAGE_KEY = 'simple_todos_v1'
  const AUTH_KEY = 'simple_todos_auth_v1'
  // SHA-256 hash (hex) of the password '0000'
  const STORED_HASH = '9af15b336e6a9619928537df30b2e6a2376569fcf9d7e773eccede65606529a0'

  // DOM
  const form = document.getElementById('todo-form')
  const input = document.getElementById('todo-input')
  const dueInput = document.getElementById('todo-due')
  const importantInput = document.getElementById('todo-important')
  const sortSelect = document.getElementById('sort-select')
  const filterImportant = document.getElementById('filter-important')
  const list = document.getElementById('todo-list')
  const clearBtn = document.getElementById('clear-completed')
  const editModalEl = document.getElementById('edit-modal')
  const editText = document.getElementById('edit-text')
  const editDue = document.getElementById('edit-due')
  const editImportant = document.getElementById('edit-important')
  const editSave = document.getElementById('edit-save')
  // login elements
  const loginModalEl = document.getElementById('login-modal')
  const loginPassword = document.getElementById('login-password')
  const loginSubmit = document.getElementById('login-submit')
  const loginError = document.getElementById('login-error')
  const logoutBtn = document.getElementById('logout-btn')

  let todos = []
  let currentEditId = null
  let editModal = null
  let currentSort = 'none'
  let onlyImportant = false
  let loginModal = null

  // No notifications: keep silent, no alerts/toasts

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      todos = raw ? JSON.parse(raw) : []
    } catch (e) {
      console.error('Failed to load todos', e)
      todos = []
    }
  }

  function sha256Hex(text) {
    const enc = new TextEncoder()
    return crypto.subtle.digest('SHA-256', enc.encode(text)).then((buf) => {
      const b = new Uint8Array(buf)
      return Array.from(b).map((x) => x.toString(16).padStart(2, '0')).join('')
    })
  }

  function isAuthenticated() {
    return localStorage.getItem(AUTH_KEY) === '1'
  }

  function setUIEnabled(enabled) {
    // enable/disable form controls and filter/sort
    if (input) input.disabled = !enabled
    if (dueInput) dueInput.disabled = !enabled
    if (importantInput) importantInput.disabled = !enabled
    if (sortSelect) sortSelect.disabled = !enabled
    if (filterImportant) filterImportant.disabled = !enabled
    if (clearBtn) clearBtn.disabled = !enabled
    // logout button visible only when enabled
    if (logoutBtn) logoutBtn.style.display = enabled ? 'inline-block' : 'none'
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(todos))
    } catch (e) {
      console.error('Failed to save todos', e)
    }
  }

  function render() {
    list.innerHTML = ''

    // apply filter and sort to a copy so original order is preserved in storage
    let view = todos.slice()
    if (onlyImportant) view = view.filter((t) => !!t.important)
    if (currentSort === 'due-asc') {
      view.sort((a, b) => compareDue(a.due, b.due))
    } else if (currentSort === 'due-desc') {
      view.sort((a, b) => -compareDue(a.due, b.due))
    }

    view.forEach((t) => {
      const li = document.createElement('li')
      li.className = 'list-group-item d-flex justify-content-between align-items-center'

      const left = document.createElement('div')
      left.className = 'd-flex align-items-center'

      const chkWrapper = document.createElement('div')
      chkWrapper.className = 'form-check me-2'

      const chk = document.createElement('input')
      chk.className = 'form-check-input'
      chk.type = 'checkbox'
      chk.checked = !!t.done
      chk.id = `chk-${t.id}`
      chk.addEventListener('change', () => toggleDone(t.id))

      const label = document.createElement('label')
      label.className = 'form-check-label ms-2 mb-0'
      label.setAttribute('for', chk.id)
      label.textContent = t.text
      if (t.done) {
        label.classList.add('text-decoration-line-through', 'text-muted')
      }

      chkWrapper.appendChild(chk)
      left.appendChild(chkWrapper)
      left.appendChild(label)

      const actions = document.createElement('div')
      const editBtn = document.createElement('button')
      editBtn.className = 'btn btn-sm btn-outline-secondary me-2'
      editBtn.textContent = '編集'
      editBtn.addEventListener('click', () => openEditModal(t.id))

      const del = document.createElement('button')
      del.className = 'btn btn-sm btn-outline-danger'
      del.textContent = '削除'
      del.addEventListener('click', () => removeTodo(t.id))
      actions.appendChild(editBtn)
      actions.appendChild(del)

      // show due and important in item body
      if (t.due) {
        const dueSpan = document.createElement('small')
        dueSpan.className = 'text-muted d-block'
        dueSpan.textContent = `締切: ${formatDue(t.due)}`
        left.appendChild(dueSpan)
      }
      if (t.important) {
        const badge = document.createElement('span')
        badge.className = 'badge bg-danger ms-2'
        badge.textContent = '重要'
        // append to left so it shows near text
        left.appendChild(badge)
      }

      li.appendChild(left)
      li.appendChild(actions)
      list.appendChild(li)
    })
  }

  function compareDue(aIso, bIso) {
    // null/undefined treated as greater (so they go to the end in ascending)
    if (!aIso && !bIso) return 0
    if (!aIso) return 1
    if (!bIso) return -1
    const a = new Date(aIso).getTime()
    const b = new Date(bIso).getTime()
    return a - b
  }

  function formatDue(iso) {
    try {
      if (!iso) return ''
      const d = new Date(iso)
      return d.toLocaleString()
    } catch (e) {
      return ''
    }
  }

  // Simple toast using Bootstrap alert classes (ephemeral)
  function showToast(message, ms = 2000) {
    try {
      const container = document.getElementById('toast-container') || document.body
      const alert = document.createElement('div')
      alert.className = 'alert alert-primary shadow-sm'
      alert.role = 'alert'
      alert.style.minWidth = '180px'
      alert.textContent = message
      container.appendChild(alert)
      setTimeout(() => {
        alert.classList.add('fade')
        // remove after fade short delay
        setTimeout(() => container.removeChild(alert), 300)
      }, ms)
    } catch (e) {
      // silent
      console.log(message)
    }
  }

  function showLoginModal() {
    if (!loginModal && loginModalEl) loginModal = new bootstrap.Modal(loginModalEl)
    if (loginModal) loginModal.show()
    // clear previous
    if (loginError) loginError.style.display = 'none'
    if (loginPassword) loginPassword.value = ''
  }

  function tryLogin() {
    const pw = loginPassword ? loginPassword.value || '' : ''
    sha256Hex(pw).then((hex) => {
      if (hex === STORED_HASH) {
        localStorage.setItem(AUTH_KEY, '1')
        setUIEnabled(true)
        if (loginModal) loginModal.hide()
        // initialize after auth
        load()
        render()
        showToast('認証に成功しました')
      } else {
        if (loginError) loginError.style.display = 'block'
        showToast('パスワードが違います')
      }
    })
  }

  function doLogout() {
    localStorage.removeItem(AUTH_KEY)
    setUIEnabled(false)
    // hide todo list
    list.innerHTML = ''
    showLoginModal()
  }

  function addTodo(text) {
    if (!text || !text.trim()) return
    const dueVal = dueInput && dueInput.value ? new Date(dueInput.value).toISOString() : null
    const importantVal = !!(importantInput && importantInput.checked)
    const todo = { id: Date.now().toString(), text: text.trim(), done: false, due: dueVal, important: importantVal }
    todos.unshift(todo)
    save()
    render()
    showToast('追加しました')
    // clear form extras
    if (dueInput) dueInput.value = ''
    if (importantInput) importantInput.checked = false
  }

  // Attach login handlers
  if (loginSubmit) loginSubmit.addEventListener('click', tryLogin)
  if (loginPassword) loginPassword.addEventListener('keydown', (e) => { if (e.key === 'Enter') tryLogin() })
  if (logoutBtn) logoutBtn.addEventListener('click', doLogout)

  // sort/filter handlers
  if (sortSelect) {
    sortSelect.addEventListener('change', (e) => {
      currentSort = e.target.value || 'none'
      render()
    })
  }
  if (filterImportant) {
    filterImportant.addEventListener('change', (e) => {
      onlyImportant = !!e.target.checked
      render()
    })
  }

  function toggleDone(id) {
    todos = todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    save()
    render()
  }

  function removeTodo(id) {
    todos = todos.filter((t) => t.id !== id)
    save()
    render()
  }

  // Edit modal helpers
  function toLocalInputValue(iso) {
    if (!iso) return ''
    const d = new Date(iso)
    // shift to local timezone so datetime-local shows correctly
    const tz = d.getTimezoneOffset()
    d.setMinutes(d.getMinutes() - tz)
    return d.toISOString().slice(0, 16)
  }

  function openEditModal(id) {
    const t = todos.find((x) => x.id === id)
    if (!t) return
    currentEditId = id
    editText.value = t.text
    editDue.value = t.due ? toLocalInputValue(t.due) : ''
    editImportant.checked = !!t.important
    if (!editModal && editModalEl) editModal = new bootstrap.Modal(editModalEl)
    if (editModal) editModal.show()
  }

  function saveEdit() {
    if (!currentEditId) return
    const idx = todos.findIndex((x) => x.id === currentEditId)
    if (idx === -1) return
    const newText = editText.value || todos[idx].text
    const newDue = editDue.value ? new Date(editDue.value).toISOString() : null
    const newImportant = !!editImportant.checked
    todos[idx] = { ...todos[idx], text: newText.trim(), due: newDue, important: newImportant }
    save()
    render()
    if (editModal) editModal.hide()
    showToast('更新しました')
    currentEditId = null
  }

    // confirmDelete removed: delete is immediate without popups

  function clearCompleted() {
    todos = todos.filter((t) => !t.done)
    save()
    render()
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault()
    addTodo(input.value)
    input.value = ''
    input.focus()
  })

  if (editSave) editSave.addEventListener('click', saveEdit)

  clearBtn.addEventListener('click', clearCompleted)

  // init: authentication gating
  if (isAuthenticated()) {
    setUIEnabled(true)
    load()
    render()
  } else {
    setUIEnabled(false)
    showLoginModal()
  }
})()
