import { useState } from 'react'
import { TEST_REPO_SERVICE } from './packages/sqlite/templates/test.repo.service'
import type { TestEntity } from './packages/sqlite/templates/test.entity'
import { useOnStart } from './shared/logic/events/use-on-start.hook'
import './App.css'

function App() {
  const [isReady, setIsReady] = useState(false)
  const [items, setItems] = useState<TestEntity[]>([])
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')

  // Initialize service
  useOnStart(TEST_REPO_SERVICE, () => {
    setIsReady(true)
    loadItems()
  })

  const loadItems = async () => {
    try {
      const all = await TEST_REPO_SERVICE.findAll()
      setItems(all)
    } catch (e) {
      console.error(e)
    }
  }

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !description) return

    try {
      // In typeorm browser, we might need an ID if we use uuid or increment.
      // Let's create an entity-like object
      const entity = {
        id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
        name,
        description,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as TestEntity

      await TEST_REPO_SERVICE.persist(entity)
      setName('')
      setDescription('')
      loadItems()
    } catch (e) {
      console.error(e)
      alert("Error adding item: " + (e as Error).message)
    }
  }

  const handleDelete = async (item: TestEntity) => {
    try {
      await TEST_REPO_SERVICE.remove(item)
      loadItems()
    } catch (e) {
      console.error(e)
    }
  }

  return (
    <div style={{ padding: '2rem', maxWidth: '600px', margin: '0 auto', textAlign: 'left' }}>
      <header style={{ marginBottom: '2rem', textAlign: 'center' }}>
        <h1>SQLite Test Repo Service</h1>
        <p>Status: {isReady ? <span style={{ color: 'green' }}>Ready</span> : <span style={{ color: 'orange' }}>Initializing DB...</span>}</p>
      </header>

      {isReady && (
        <>
          <form onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <label>Name (Unique)</label>
              <input 
                value={name} 
                onChange={e => setName(e.target.value)} 
                placeholder="Enter item name..." 
                style={{ padding: '0.5rem', borderRadius: '4px', border: '1px solid #ccc' }}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <label>Description</label>
              <input 
                value={description} 
                onChange={e => setDescription(e.target.value)} 
                placeholder="Enter description..." 
                style={{ padding: '0.5rem', borderRadius: '4px', border: '1px solid #ccc' }}
              />
            </div>
            <button type="submit" style={{ padding: '0.5rem', background: '#38bdf8', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
              Add Test Entity
            </button>
          </form>

          <div>
            <h2>Database Records ({items.length})</h2>
            {items.length === 0 ? (
              <p>No records found in database.</p>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0 }}>
                {items.map(item => (
                  <li key={item.id} style={{ padding: '1rem', border: '1px solid #475569', borderRadius: '4px', marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <strong>{item.name}</strong>
                      <p style={{ margin: '0.5rem 0', color: '#94a3b8' }}>{item.description}</p>
                      <small>ID: {item.id}</small>
                    </div>
                    <button onClick={() => handleDelete(item)} style={{ padding: '0.5rem', background: '#f87171', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
                      Delete
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  )
}

export default App
