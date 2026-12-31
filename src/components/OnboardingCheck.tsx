import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useProfile } from "../hooks/useProfile";
import { ProfileSetup } from "./ProfileSetup";
import { Button, Card, Progress } from "./ui";

export function OnboardingCheck({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const { hasCompletedSetup, isLoading, error, refresh } = useProfile();
  const [showSetup, setShowSetup] = useState(false);

  useEffect(() => {
    if (!isLoading && !error && !hasCompletedSetup) {
      setShowSetup(true);
    }
  }, [isLoading, error, hasCompletedSetup]);

  if (isLoading) {
    return <Progress fullScreen />;
  }

  // A profile that exists but could not be read must never be mistaken for
  // "no profile yet": running setup again would overwrite it.
  if (error) {
    return (
      <main className="centered-screen">
        <Card variant="elevated" className="onboarding-card center-align stack">
          <p className="headline bold">{t("setup.profileUnreadable")}</p>
          <p className="supporting">
            {t("setup.profileUnreadableHint")}
          </p>
          <div>
            <Button onClick={() => window.location.reload()}>{t("common.reload")}</Button>
          </div>
        </Card>
      </main>
    );
  }

  if (showSetup) {
    return (
      <ProfileSetup
        onComplete={() => {
          refresh();
          setShowSetup(false);
        }}
      />
    );
  }

  return <>{children}</>;
}
