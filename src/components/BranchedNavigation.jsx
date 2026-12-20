import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
  ArrowLeftRight,
  ChevronDown,
  FileSearch,
  FolderOpen,
  LayoutDashboard,
  ShieldCheck,
  Upload
} from 'lucide-react'
import './BranchedNavigation.css'

const groups = [
  {
    id: 'workspace',
    label: 'Workspace',
    items: [
      { name: 'Overview', path: '/dashboard', icon: LayoutDashboard },
      { name: 'Cases', path: '/cases', icon: FolderOpen },
      { name: 'Evidence Records', path: '/evidence-records', icon: FileSearch },
      { name: 'Upload Evidence', path: '/upload', icon: Upload }
    ]
  },
  {
    id: 'custody',
    label: 'Chain of Custody',
    items: [
      { name: 'Custody Transfers', path: '/transfers', icon: ArrowLeftRight },
      { name: 'Audit & Verification', path: '/audit', icon: ShieldCheck }
    ]
  }
]

export default function BranchedNavigation({ onNavigate }) {
  const [openGroups, setOpenGroups] = useState(
    () => new Set(groups.map((group) => group.id))
  )

  function toggleGroup(groupId) {
    setOpenGroups((current) => {
      const next = new Set(current)

      if (next.has(groupId)) {
        next.delete(groupId)
      } else {
        next.add(groupId)
      }

      return next
    })
  }

  return (
    <nav
      className="branched-navigation flex-1 overflow-y-auto p-4"
      aria-label="Workspace navigation"
    >
      {groups.map((group) => {
        const isOpen = openGroups.has(group.id)
        const panelId = `navigation-${group.id}`

        return (
          <section
            key={group.id}
            className="branched-navigation__group"
            data-open={isOpen}
          >
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => toggleGroup(group.id)}
              className="branched-navigation__toggle"
            >
              <span>{group.label}</span>
              <ChevronDown
                size={16}
                className="branched-navigation__chevron"
              />
            </button>

            <div
              id={panelId}
              className="branched-navigation__fold"
              aria-hidden={!isOpen}
            >
              <div className="branched-navigation__items">
                {group.items.map((item, index) => {
                  const Icon = item.icon

                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path === '/dashboard'}
                      onClick={onNavigate}
                      style={{ '--branch-delay': `${80 + index * 45}ms` }}
                      tabIndex={isOpen ? undefined : -1}
                      className={({ isActive }) =>
                        `branched-navigation__link ${
                          isActive ? 'branched-navigation__link--active' : ''
                        }`
                      }
                    >
                      <Icon size={18} />
                      <span>{item.name}</span>
                    </NavLink>
                  )
                })}
              </div>
            </div>
          </section>
        )
      })}
    </nav>
  )
}
