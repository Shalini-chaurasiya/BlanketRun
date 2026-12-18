import { useContext } from "react";
import NotificationContext from "../context/notificationStore.js";

export default function useNotifications() {
    const context = useContext(NotificationContext);

    if (!context) {
        throw new Error(
            "useNotifications must be used inside NotificationProvider",
        );
    }

    return context;
}
