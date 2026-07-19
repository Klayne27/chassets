import { Lock, UserRound } from "lucide-react";
import ChaMark from "../ui/ChaMark.jsx";
import { APP_NAME } from "../../lib/constants.js";
import { useLockStore } from "../../stores/lockStore.js";
import ThemeToggle from "./ThemeToggle.jsx";
import { NavLink } from "react-router-dom";

export default function TopBar() {
  const lock = useLockStore((s) => s.lock);

  return (
    <header className="lg:hidden navbar sticky top-0 z-30 border-b-2 flex items-center justify-between px-4 py-2.5">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-accent border-2 border-line grid place-items-center">
          <ChaMark className="w-5 h-5" />
        </div>
        <span className="font-hand text-2xl leading-none">{APP_NAME}</span>
      </div>
      <div className="flex items-center gap-1">
        <ThemeToggle />
        <button className="icon-btn" onClick={lock} aria-label="Lock app">
          <Lock className="w-5 h-5" />
        </button>
        <NavLink
          to={"/profile"}
          className="icon-btn"
          // onClick={onNavigate}
          // aria-label={item.label}
        >
          <UserRound />
        </NavLink>
      </div>
    </header>
  );
}
