import CreateForm from "./CreateForm";

export const metadata = { title: "New faceoff — Faceoff" };

export default function NewCompetitionPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
        Create a <span className="text-gradient">faceoff</span>
      </h1>
      <p className="mt-2 text-muted">
        Add a subject and at least two competitors. Photos required.
      </p>
      <div className="mt-8">
        <CreateForm />
      </div>
    </div>
  );
}
