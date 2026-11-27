import ReactDOM from "react-dom/client";
import App from "./App";
import { StoreProvider } from "./context";
import "./styles.css";
import ServerApp, { EnquiryForm } from "./manage/ServerApp";
ReactDOM.createRoot(document.getElementById("root")!).render(
  location.pathname.startsWith("/dang-ky") ? (
    <EnquiryForm />
  ) : !location.pathname.startsWith("/demo-v2") ? (
    <ServerApp />
  ) : (
    <StoreProvider>
      <a className="server-mode-link" href="/quan-tri">
        Mở quản trị có đăng nhập
      </a>
      <App />
    </StoreProvider>
  ),
);
