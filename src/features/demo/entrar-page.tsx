import { BriefcaseIcon, ShieldCheckIcon, UserIcon } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Logo } from '@/components/logo'
import { ROLE_LABELS, type Role } from '@/config/roles'
import { useDemoSession } from '@/demo'

const OPTIONS: { role: Role; icon: typeof UserIcon; text: string }[] = [
  { role: 'owner', icon: BriefcaseIcon, text: 'Ve y configura todo: ventas, finanzas, módulos y ajustes.' },
  { role: 'admin', icon: ShieldCheckIcon, text: 'Gestiona el día a día, pero no los módulos ni la propiedad.' },
  { role: 'staff', icon: UserIcon, text: 'Opera inventario y despacho; no ve ventas ni finanzas.' },
]

/** Pantalla de entrada: explica la demo y deja elegir con qué rol probarla. */
export default function EntrarPage() {
  const { setRole } = useDemoSession()
  const navigate = useNavigate()

  function enter(role: Role) {
    setRole(role)
    navigate('/', { replace: true })
  }

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col justify-center gap-6 p-4 pt-14">
      <Logo />
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">Prueba Gestia con un negocio de ejemplo</h1>
        <p className="text-sm text-muted-foreground">
          Es una demo con datos ficticios de «Distribuidora Andina». Todo se guarda solo en este navegador y puedes restablecerlo cuando quieras.
        </p>
        <p className="text-sm text-muted-foreground">Elige con qué rol entrar; podrás cambiarlo en cualquier momento desde la barra de arriba.</p>
      </header>
      <ul className="grid gap-3 sm:grid-cols-3">
        {OPTIONS.map(({ role, icon: Icon, text }) => (
          <li key={role}>
            <button
              type="button"
              onClick={() => enter(role)}
              className="flex h-full w-full flex-col items-start gap-2 rounded-lg border border-border bg-card p-4 text-left outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Icon className="size-5 text-primary" aria-hidden="true" />
              <span className="font-medium">Entrar como {ROLE_LABELS[role]}</span>
              <span className="text-sm text-muted-foreground">{text}</span>
            </button>
          </li>
        ))}
      </ul>
    </main>
  )
}
