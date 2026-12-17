import { useState } from "react";
import { DOG_SIZES, sizeLabel, type DogSize } from "../classify/sizeCalibration.ts";
import type { DogInput, LibraryApi } from "../hooks/useLibrary.ts";
import type { Dog } from "../storage/library.ts";
import { DogPhoto } from "./DogPhoto.tsx";
import { PhotoCrop } from "./PhotoCrop.tsx";

const BREEDS = [
  "Mixed",
  "Labrador",
  "Golden Retriever",
  "German Shepherd",
  "French Bulldog",
  "Poodle",
  "Beagle",
  "Chihuahua",
  "Dachshund",
  "Corgi",
  "Husky",
  "Shiba Inu",
  "Pit Bull",
  "Rottweiler",
];

export function DogsScreen({ library }: { library: LibraryApi }) {
  const [editing, setEditing] = useState<Dog | "new" | null>(null);

  return (
    <div>
      <header className="flex items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[2rem] leading-none">Dogs</h1>
          <p className="mt-2 text-sm text-ink-soft">Size changes how pitch is judged.</p>
        </div>
        <button
          type="button"
          className="min-h-11 rounded-full bg-terracotta px-4 text-sm font-semibold text-white"
          onClick={() => setEditing("new")}
        >
          Add dog
        </button>
      </header>

      {library.dogs.length === 0 ? (
        <p className="mt-8 rounded-[28px] bg-surface px-5 py-6 text-sm leading-6 text-ink-soft">
          No dogs yet. Add one, or just listen. The first bark saves a medium dog named My dog, and you can rename them here.
        </p>
      ) : (
        <ul className="mt-6 grid gap-3">
          {library.dogs.map((dog) => {
            const selected = library.activeDog?.id === dog.id;
            return (
              <li key={dog.id}>
                <div
                  className={`flex items-center gap-3 rounded-[24px] bg-surface p-3 ${
                    selected ? "ring-2 ring-terracotta" : ""
                  }`}
                >
                  <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => library.selectDog(dog.id)}>
                    <DogPhoto photoId={dog.photoId} name={dog.name} />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{dog.name}</span>
                      <span className="block truncate text-sm text-ink-soft">
                        {sizeLabel(dog.size)}
                        {dog.breed ? ` · ${dog.breed}` : ""}
                        {selected ? " · Active" : ""}
                      </span>
                    </span>
                  </button>
                  <button type="button" className="min-h-11 shrink-0 rounded-full px-3 text-sm font-semibold" onClick={() => setEditing(dog)}>
                    Edit
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editing && (
        <DogForm
          dog={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSave={async (input) => {
            await library.saveDog(input);
            setEditing(null);
          }}
          onDelete={
            editing === "new"
              ? undefined
              : async () => {
                  if (confirm(`Remove ${editing.name} and their bark log?`)) {
                    await library.deleteDog(editing.id);
                    setEditing(null);
                  }
                }
          }
        />
      )}
    </div>
  );
}

function DogForm({
  dog,
  onClose,
  onSave,
  onDelete,
}: {
  dog: Dog | null;
  onClose: () => void;
  onSave: (input: DogInput) => Promise<void>;
  onDelete?: () => Promise<void>;
}) {
  const [name, setName] = useState(dog?.name ?? "");
  const [breed, setBreed] = useState(dog?.breed ?? "");
  const [size, setSize] = useState<DogSize>(dog?.size ?? "medium");
  const [photoBlob, setPhotoBlob] = useState<Blob | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(): Promise<void> {
    setSaving(true);
    try {
      await onSave({ id: dog?.id, name, breed, size, photoBlob });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-ink/40 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:items-center">
      <form
        className="max-h-[92dvh] w-full max-w-[480px] overflow-y-auto rounded-[28px] bg-surface p-5"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <h2 className="font-display text-2xl">{dog ? "Edit dog" : "Add a dog"}</h2>
        {cropFile ? (
          <div className="mt-4">
            <PhotoCrop
              file={cropFile}
              onCancel={() => setCropFile(null)}
              onSave={(blob) => {
                if (preview) URL.revokeObjectURL(preview);
                setPhotoBlob(blob);
                setPreview(URL.createObjectURL(blob));
                setCropFile(null);
              }}
            />
          </div>
        ) : (
          <>
            <div className="mt-4 flex items-center gap-3">
              {preview ? (
                <img src={preview} alt="" className="size-16 rounded-2xl object-cover" />
              ) : (
                <DogPhoto photoId={dog?.photoId ?? null} name={name || "Dog"} className="size-16 rounded-2xl" />
              )}
              <label className="min-h-11 cursor-pointer rounded-full bg-paper px-4 py-3 text-sm font-semibold">
                Add photo
                <input
                  className="sr-only"
                  type="file"
                  accept="image/*"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) setCropFile(file);
                    event.target.value = "";
                  }}
                />
              </label>
            </div>
            <label className="mt-4 block text-sm font-semibold">
              Name
              <input
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="mt-1 min-h-11 w-full rounded-2xl border border-line bg-paper px-3 font-normal"
                placeholder="Miso"
              />
            </label>
            <label className="mt-3 block text-sm font-semibold">
              Breed
              <input
                value={breed}
                onChange={(event) => setBreed(event.target.value)}
                list="breeds"
                className="mt-1 min-h-11 w-full rounded-2xl border border-line bg-paper px-3 font-normal"
                placeholder="Mixed"
              />
            </label>
            <datalist id="breeds">
              {BREEDS.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
            <fieldset className="mt-4">
              <legend className="text-sm font-semibold">Size</legend>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {DOG_SIZES.map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={`min-h-11 rounded-full text-sm font-semibold ${
                      size === option ? "bg-ink text-paper" : "bg-paper text-ink"
                    }`}
                    aria-pressed={size === option}
                    onClick={() => setSize(option)}
                  >
                    {sizeLabel(option)}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button type="button" className="min-h-11 rounded-full border border-line text-sm font-semibold" onClick={onClose}>
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-11 rounded-full bg-terracotta text-sm font-semibold text-white disabled:opacity-60"
              >
                {saving ? "Saving…" : "Save"}
              </button>
            </div>
            {onDelete && (
              <button type="button" className="mt-3 min-h-11 w-full text-sm font-semibold text-terracotta-deep" onClick={() => void onDelete()}>
                Remove dog
              </button>
            )}
          </>
        )}
      </form>
    </div>
  );
}
