import { Toaster } from "sonner";
import { useTheme } from "./theme-provider";

export default function Notifications() {
  const { theme } = useTheme();
  return <Toaster theme={theme} position="bottom-right" closeButton />;
}
