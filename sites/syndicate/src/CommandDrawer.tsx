import { useEffect, useRef, useState, type RefObject } from "react";
import {
  Backpack,
  ChevronRight,
  CircleHelp,
  Database,
  House,
  Info,
  List,
  LogOut,
  Mail,
  MessageCircle,
  Settings,
  Shield,
  Swords,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";
import { brand } from "./brand";
import "./profile.css";

// Labels on the left, page names on the right. Pages marked "hero" need one.
const rows = [
  ["Spaceport Hub", "Home", House, "hero"],
  ["My Profile", "My Profile", UserRound],
  ["My Mercenary", "Hero", Swords, "hero"],
  ["My Gear", "My Gear", Shield, "hero"],
  ["Cargo Hold", "My Inventory", Backpack, "hero"],
  ["My Crew", "My Crew", UsersRound],
  ["Holo-Mail", "Holo-Mail", Mail],
  ["Settings", "Settings", Settings],
  ["Most Wanted", "Most Wanted", List],
  ["Cantina Board", "Cantina Board", MessageCircle],
  ["Field Manual / FAQ", "Field Manual", CircleHelp],
  ["Rim Database", "Rim Database", Database],
  ["About / Patch Logs", "Patch Logs", Info],
  ["Switch Profile / Sign Out", "Switch Profile", LogOut],
] as const;

const duration = 220;
export function CommandDrawer({
  open,
  close,
  go,
  page,
  unread,
  hasHero,
}: {
  open: boolean;
  close: () => void;
  go: (page: string) => void;
  page: string;
  unread: number;
  hasHero: boolean;
}) {
  // Stays mounted for the closing slide.
  const [shown, show] = useState(open);
  const dismiss = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (open) {
      show(true);
      return;
    }
    const timer = setTimeout(() => show(false), duration);
    return () => clearTimeout(timer);
  }, [open]);
  useEffect(() => {
    if (!open || !shown) return;
    const before = document.activeElement as HTMLElement | null;
    dismiss.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      before?.focus?.({ preventScroll: true });
    };
  }, [open, shown]);
  if (!open && !shown) return null;
  return (
    <div className="nav-layer" data-open={open} inert={!open}>
      <div className="nav-shade" onClick={close} />
      <nav className="nav-drawer" aria-label="Navigation">
        <div className="nav-head">
          <strong>Navigation</strong>
          <button ref={dismiss} aria-label="Close navigation" onClick={close}>
            <X size={18} />
          </button>
        </div>
        <div className="nav-list">
          {rows.map(([label, target, Icon, need]) => {
            const alert = target === "Holo-Mail" && unread > 0;
            return (
              <button
                key={label}
                className={"nav-row" + (alert ? " alert" : "")}
                aria-current={page === target ? "page" : undefined}
                disabled={!!need && !hasHero}
                onClick={() => {
                  close();
                  go(target);
                }}
              >
                <Icon size={19} />
                <span>{label}</span>
                {alert && <b aria-label={unread + " unread"}>{unread}</b>}
                <ChevronRight size={17} />
              </button>
            );
          })}
        </div>
        <div className="nav-brand">
          <img src={brand.emblem} width="40" height="40" alt="" />
          <strong>
            {brand.lead} <span>{brand.name}</span>
          </strong>
        </div>
      </nav>
    </div>
  );
}

const edge = 36,
  travel = 56;
// Swipe right from the left edge opens, swipe left closes.
export function useEdgeSwipe(
  shell: RefObject<HTMLElement | null>,
  open: boolean,
  set: (open: boolean) => void,
) {
  useEffect(() => {
    const el = shell.current;
    if (!el) return;
    let from: { x: number; y: number } | null = null;
    const down = (e: TouchEvent) => {
      const t = e.touches[0],
        left = el.getBoundingClientRect().left;
      const dialog = (e.target as Element).closest?.("dialog");
      from =
        e.touches.length === 1 && !dialog && (open || t.clientX - left <= edge)
          ? { x: t.clientX, y: t.clientY }
          : null;
    };
    const move = (e: TouchEvent) => {
      if (!from) return;
      const dx = e.touches[0].clientX - from.x,
        dy = Math.abs(e.touches[0].clientY - from.y);
      if (dy > 40) from = null;
      else if (open ? dx < -travel : dx > travel) {
        from = null;
        set(!open);
      }
    };
    el.addEventListener("touchstart", down, { passive: true });
    el.addEventListener("touchmove", move, { passive: true });
    return () => {
      el.removeEventListener("touchstart", down);
      el.removeEventListener("touchmove", move);
    };
  }, [open]);
}
