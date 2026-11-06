// smallest step: log a bit of progress without finishing
export default function SmallestStepChallenge({ stepNote, setStepNote, finish }) {
  return (
    <>
      <textarea
        value={stepNote}
        onChange={(e) => setStepNote(e.target.value)}
        placeholder="What small step did you take?"
        className="border rounded px-3 py-2 text-sm w-full"
        rows={3}
      />
      <button
        className="button px-4 py-2 rounded"
        disabled={!stepNote.trim()}
        onClick={() =>
          finish(true, { message: "Progress logged. Small steps count." })
        }
      >
        Log progress
      </button>
    </>
  );
}
