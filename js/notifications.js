export function sendNotification(title, message) {
    console.log(`Notification: ${title} - ${message}`);
    if ("Notification" in window && Notification.permission === "granted") {
        new Notification(title, { body: message });
    }
}

if ("Notification" in window && Notification.permission !== "granted") {
    Notification.requestPermission();
}
