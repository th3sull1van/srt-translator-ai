"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/context";
import { ensureNotificationPermission } from "@/lib/notify";

export function NotificationPrompt() {
  const { t, locale } = useI18n();
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission === "default") {
      // show after a short delay, not immediately on load
      const id = setTimeout(() => setShow(true), 2500);
      return () => clearTimeout(id);
    }
  }, []);

  // also hide if permission changes externally
  useEffect(() => {
    if (!show) return;
    const check = () => {
      if (Notification.permission !== "default") setShow(false);
    };
    const i = setInterval(check, 1000);
    return () => clearInterval(i);
  }, [show]);

  if (!show) return null;

  const title = locale === "en" ? "Enable notifications?" : "Ativar notificações?";
  const desc = locale === "en"
    ? "Get a sound + system notification when translation completes or fails — even when the tab is in background."
    : "Receba som + notificação do sistema quando a tradução completar ou falhar — mesmo com a aba em segundo plano.";

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-sm rounded-lg border bg-card p-4 shadow-lg">
      <p className="text-sm font-medium">{title}</p>
      <p className="mt-1 text-xs text-muted-foreground">{desc}</p>
      <div className="mt-3 flex gap-2 justify-end">
        <Button variant="ghost" size="sm" onClick={() => setShow(false)}>{t("common.cancel")}</Button>
        <Button size="sm" onClick={async () => { await ensureNotificationPermission(); setShow(false); }}>
          {locale === "en" ? "Enable" : "Ativar"}
        </Button>
      </div>
    </div>
  );
}
