// combo: check off 3 tasks in a row; state lives in the page so reset clears it
export default function ComboChallenge({
  tasks,
  activeTasks,
  comboDone,
  setComboDone,
  finish,
}) {
  return (
    <>
      <p className="text-sm text-soft">
        Check off 3 tasks in a row. {comboDone.length}/3 done
      </p>
      {comboDone.length > 0 && (
        <ul className="text-left flex flex-col gap-2">
          {comboDone.map((id) => {
            const t = tasks.find((x) => x.id === id);
            return (
              <li
                key={id}
                className="pill px-3 py-2 flex justify-between"
              >
                <span className="line-through text-faint">
                  {t?.text ?? "Task"}
                </span>
                <button
                  className="text-sm text-soft underline"
                  onClick={() =>
                    setComboDone(comboDone.filter((c) => c !== id))
                  }
                >
                  undo
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {activeTasks
        .filter((t) => !comboDone.includes(t.id))
        .slice(0, 5)
        .map((t) => (
          <button
            key={t.id}
            className="pill px-3 py-2 text-left"
            onClick={() => {
              const next = [...comboDone, t.id];
              setComboDone(next);
              if (next.length >= 3) {
                finish(true, {
                  message: "Combo complete, 3 in a row!",
                });
              }
            }}
          >
            + {t.text}
          </button>
        ))}
    </>
  );
}
