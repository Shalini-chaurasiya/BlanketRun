import { panel } from "../../components/dashboard/dashboardStyles.js";

export default function StockAlerts({ stock }) {
    const low = stock.filter((s) => s.available <= 5);

    return (
        <section className={panel}>
            {low.length
                ? low.map((s) => (
                      <p className="py-2" key={s.itemType}>
                          {s.item} · {s.available} available
                      </p>
                  ))
                : "No low-stock alerts."}
        </section>
    );
}
