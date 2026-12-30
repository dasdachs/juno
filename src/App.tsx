import { BrowserRouter } from "react-router-dom";
import { VaultProvider } from "./contexts/VaultContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import { ToastProvider } from "./contexts/ToastContext";
import { DateFormatProvider } from "./contexts/DateFormatContext";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { UpdateNotification } from "./components/UpdateNotification";
import { RootRouter } from "./pages/RootRouter";
import { ServicesProvider } from "./services/ServicesContext";
import type { Services } from "./services/types";

export default function App({ services }: { services: Services }) {
  return (
    <ErrorBoundary>
      <ServicesProvider value={services}>
        <ThemeProvider>
          <BrowserRouter>
            <VaultProvider
              vault={services.vault}
              settings={services.settings}
              stayUnlocked={services.stayUnlocked}
            >
              <ToastProvider>
                <DateFormatProvider settings={services.settings}>
                  <RootRouter />
                  <UpdateNotification />
                </DateFormatProvider>
              </ToastProvider>
            </VaultProvider>
          </BrowserRouter>
        </ThemeProvider>
      </ServicesProvider>
    </ErrorBoundary>
  );
}
