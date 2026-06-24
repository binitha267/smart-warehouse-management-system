export default function NotificationsPage() {
  return (
    <div className="bg-white p-6 rounded">
      <h2 className="font-display text-xl font-bold">
        Notifications
      </h2>

      <ul className="mt-4 space-y-2">
        <li>Low stock alert</li>
        <li>Order received</li>
        <li>Transfer completed</li>
      </ul>
    </div>
  );
}
