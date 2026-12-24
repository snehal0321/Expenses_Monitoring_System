import { useContext, useState, useRef, useEffect } from "react";
import { AuthContext } from "../AuthContext.jsx";
import userIcon from "../assets/profile.jpg";
import "./ProfileMenu.css";

export default function ProfileMenu() {
  const { user, logout } = useContext(AuthContext);
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const close = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div ref={menuRef} className="profile-menu">
      <button onClick={() => setOpen((o) => !o)} className="profile-button" aria-haspopup="menu" aria-expanded={open}>
        <img className="user-icon" src={userIcon} alt="" />
        <span className="username">{user}</span>
      </button>
      {open && (
        <div className="profile-dropdown" role="menu">
          <div className="dropdown-header">Signed in as <strong>{user}</strong></div>
          <button className="logout-button" role="menuitem" onClick={logout}>Log out</button>
        </div>
      )}
    </div>
  );
}
