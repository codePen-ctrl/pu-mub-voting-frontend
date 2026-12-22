import { useState, type FormEvent } from "react"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"
import { authApi } from "@/api/auth-api"
import { useAuth } from "@/auth/AuthContext"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export default function FirstLoginPasswordPage() {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setError("")
    if (newPassword !== confirmPassword) {
      setError("The new passwords do not match.")
      return
    }
    if (currentPassword === newPassword) {
      setError("Choose a password different from your temporary password.")
      return
    }
    if (newPassword.length < 8 || newPassword.length > 128 ||
        !/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) ||
        !/[0-9]/.test(newPassword) || !/[^A-Za-z0-9]/.test(newPassword)) {
      setError("Use 8–128 characters including uppercase, lowercase, a number and a special character.")
      return
    }
    setBusy(true)
    try {
      const response = await authApi.changePassword({ currentPassword, newPassword })
      if (!response.success) throw new Error(response.message)
      signOut()
      toast.success("Password changed. Sign in with your new password.")
      navigate("/login", { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to change your password.")
    } finally {
      setBusy(false)
    }
  }

  async function handleLogout() {
    if (busy) return
    setBusy(true)
    try {
      await authApi.logout()
      signOut()
      navigate("/login", { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign out. Please try again.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-muted/30 px-4 py-8">
      <div className="w-full max-w-md space-y-5 rounded-2xl border bg-card p-6 shadow-sm">
        <h1 className="text-2xl font-bold">Set your new password</h1>
        <p className="text-sm text-muted-foreground">For your security, replace your temporary password before accessing CampusVote.</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="space-y-2">
            <Label htmlFor="temporary-password">Current temporary password</Label>
            <Input id="temporary-password" autoComplete="current-password" type="password" required disabled={busy} value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="first-new-password">New password</Label>
            <Input id="first-new-password" autoComplete="new-password" type="password" minLength={8} maxLength={128} required disabled={busy} value={newPassword} onChange={event => setNewPassword(event.target.value)} />
            <p className="text-xs text-muted-foreground">8–128 characters, uppercase, lowercase, number, special character.</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="first-confirm-password">Confirm new password</Label>
            <Input id="first-confirm-password" autoComplete="new-password" type="password" minLength={8} maxLength={128} required disabled={busy} value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} />
          </div>
          <Button type="submit" className="w-full" disabled={busy}>{busy ? "Please wait..." : "Change password"}</Button>
          <Button type="button" variant="outline" className="w-full" disabled={busy} onClick={handleLogout}>Sign out</Button>
        </form>
      </div>
    </main>
  )
}
