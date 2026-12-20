import './LoginGridScan.css'

export default function LoginGridScan() {
  return (
    <div className="login-grid-scan" aria-hidden="true">
      <div className="login-grid-scan__backdrop" />
      <div className="login-grid-scan__floor" />
      <div className="login-grid-scan__beam" />
      <div className="login-grid-scan__glow" />
    </div>
  )
}
