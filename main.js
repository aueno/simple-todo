// Simple Todo app using localStorage
(function () {
  const STORAGE_KEY = 'simple_todos_v1'

  // DOM
  const form = document.getElementById('todo-form')
  const input = document.getElementById('todo-input')
  const list = document.getElementById('todo-list')
  const clearBtn = document.getElementById('clear-completed')

  let todos = []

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

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(todos))
    } catch (e) {
      console.error('Failed to save todos', e)
    }
  }

  function render() {
    list.innerHTML = ''

    todos.forEach((t) => {
      const li = document.createElement('li')
      li.className = 'flex items-center justify-between p-2 border rounded'

      const left = document.createElement('div')
      left.className = 'flex items-center gap-3'

      const chk = document.createElement('input')
      chk.type = 'checkbox'
      chk.checked = !!t.done
      chk.addEventListener('change', () => toggleDone(t.id))

      const label = document.createElement('span')
      label.textContent = t.text
      if (t.done) label.className = 'line-through text-gray-400'

      left.appendChild(chk)
      left.appendChild(label)

      const actions = document.createElement('div')
    const del = document.createElement('button')
    del.className = 'text-red-500 hover:underline text-sm'
    del.textContent = '削除'
    del.addEventListener('click', () => removeTodo(t.id))
      actions.appendChild(del)

      li.appendChild(left)
      li.appendChild(actions)
      list.appendChild(li)
    })

  }

  function addTodo(text) {
    if (!text || !text.trim()) return
    const todo = { id: Date.now().toString(), text: text.trim(), done: false }
    todos.unshift(todo)
    save()
    render()
    showToast('追加しました')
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

  clearBtn.addEventListener('click', clearCompleted)

  // init
  load()
  render()
})()
