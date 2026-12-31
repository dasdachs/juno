import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "beercss/dist/cdn/beer.min.css";
import "./styles/theme.css";
import "./styles/app.css";
import "./styles/calendar.css";
import "./styles/devices.css";
import "./styles/logging.css";
import "./styles/onboarding.css";
import "./styles/pages.css";
import "./styles/settings.css";
import App from "./App";
import { loadTranslations } from "./i18n";
import { createServices } from "./services/createServices";

const services = createServices();
const root = document.getElementById("root")!;

function start() {
  createRoot(root).render(
    <StrictMode>
      <App services={services} />
    </StrictMode>,
  );
}

function showLoadFailure() {
  // English on purpose: the translations are what is missing
  root.textContent = "Juno could not load. Check your connection and reload the page.";
}

void loadTranslations().then(start, showLoadFailure);
