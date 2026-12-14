import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Menu,
  Search,
  X,
  Play,
  Upload,
  Image,
  Video,
  Trash2,
} from "lucide-react";
import exifr from "exifr";
import hero from "./assets/hero-sunset.jpeg";
import logo from "./assets/impression-archive.png";
import { supabase } from "./lib/supabase";
import "./admin.css";

/* =========================================================
   DYNAMIC LOCAL MEDIA COLLECTION
   ========================================================= */

const mediaFiles = import.meta.glob(
  "./assets/photos/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP,mp4,webm,mov,MP4,WEBM,MOV}",
  {
    eager: true,
    query: "?url",
    import: "default",
  }
);

/* =========================================================
   CONSTANTS
   ========================================================= */

const STORAGE_BUCKET = "Media";

const CATEGORY_SUGGESTIONS = [
  "Photography",
  "Nature",
  "Sky",
  "Street",
  "Cars",
  "Devotional",
  "Beach",
  "Food",
];

/* =========================================================
   HELPERS
   ========================================================= */

function getFileName(path) {
  return path
    .split("/")
    .pop()
    .replace(/\.[^/.]+$/, "");
}

/* =========================================================
   MAKE CLEAN TITLE
   ========================================================= */

function makeTitle(fileName) {
  let title = fileName
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  title = title
    .replace(/^IMG\s*/i, "")
    .replace(/^PHOTO\s*/i, "")
    .replace(/^DSC\s*/i, "")
    .trim();

  if (!title || /^\d[\d\s:.-]*$/.test(title)) {
    return "Untitled Impression";
  }

  return title.replace(
    /\b\w/g,
    (letter) => letter.toUpperCase()
  );
}

/* =========================================================
   AUTOMATIC CATEGORY
   ========================================================= */

function getCategory(fileName) {
  const name = fileName.toLowerCase();

  if (
    name.includes("sky") ||
    name.includes("cloud") ||
    name.includes("sunset") ||
    name.includes("sunrise")
  ) {
    return "Sky";
  }

  if (
    name.includes("street") ||
    name.includes("city") ||
    name.includes("building") ||
    name.includes("road")
  ) {
    return "Street";
  }

  if (
    name.includes("nature") ||
    name.includes("tree") ||
    name.includes("mountain") ||
    name.includes("lake") ||
    name.includes("flower")
  ) {
    return "Nature";
  }

  return "Photography";
}

/* =========================================================
   CHECK VIDEO
   ========================================================= */

function isVideo(path) {
  return /\.(mp4|webm|mov)$/i.test(path);
}

/* =========================================================
   READ ACTUAL PHOTO CAPTURE DATE
   ========================================================= */

async function readCaptureDate(url) {
  try {
    const response = await fetch(url);

    if (!response.ok) {
      return null;
    }

    const blob = await response.blob();

    const exif = await exifr.parse(blob, {
      pick: [
        "DateTimeOriginal",
        "CreateDate",
        "ModifyDate",
      ],
    });

    return (
      exif?.DateTimeOriginal ||
      exif?.CreateDate ||
      exif?.ModifyDate ||
      null
    );
  } catch (error) {
    console.warn(
      "Could not read photo EXIF date:",
      error
    );

    return null;
  }
}

/* =========================================================
   READ EXIF FROM FILE
   ========================================================= */

async function readFileCaptureDate(file) {
  try {
    const exif = await exifr.parse(file, {
      pick: [
        "DateTimeOriginal",
        "CreateDate",
        "ModifyDate",
      ],
    });

    return (
      exif?.DateTimeOriginal ||
      exif?.CreateDate ||
      exif?.ModifyDate ||
      null
    );
  } catch (error) {
    console.warn(
      "Could not read uploaded photo EXIF date:",
      error
    );

    return null;
  }
}

/* =========================================================
   FORMAT DATE
   ========================================================= */

function formatDate(date) {
  if (!date) {
    return "Date unavailable";
  }

  const parsedDate =
    date instanceof Date
      ? date
      : new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleDateString(
    "en-US",
    {
      year: "numeric",
      month: "short",
      day: "numeric",
    }
  );
}

/* =========================================================
   BUILD INITIAL LOCAL MEDIA
   ========================================================= */

function createInitialMedia() {
  return Object.entries(mediaFiles).map(
    ([path, src], index) => {
      const fileName = getFileName(path);
      const video = isVideo(path);

      return {
        id: `local-${path}-${index}`,
        src,
        fileName,
        title: makeTitle(fileName),
        category: getCategory(fileName),
        kind: video ? "video" : "photo",
        date: null,
        sortDate: 0,
        meta: "Personal Archive",
        source: "local",
      };
    }
  );
}

/* =========================================================
   NAVBAR
   ========================================================= */

function Navbar({ page, setPage }) {
  const [open, setOpen] = useState(false);

  const go = (p) => {
    setPage(p);
    setOpen(false);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  return (
    <header
      className={`nav ${
        page === "home"
          ? "home-nav"
          : "inner-nav"
      }`}
    >
      <button
        className="brand"
        onClick={() => go("home")}
        type="button"
      >
        <img
          src={logo}
          alt="Impression.Archive"
          className="nav-logo"
          draggable="false"
        />
      </button>

      <nav
        className={
          open
            ? "navlinks open"
            : "navlinks"
        }
      >
        {["home", "archive", "about"].map(
          (p) => (
            <button
              key={p}
              className={
                page === p
                  ? "active"
                  : ""
              }
              onClick={() => go(p)}
              type="button"
            >
              {p[0].toUpperCase() +
                p.slice(1)}
            </button>
          )
        )}
      </nav>

      <div className="nav-actions">
        <button
          className="icon-btn menu-btn"
          aria-label="Menu"
          onClick={() =>
            setOpen(!open)
          }
          type="button"
        >
          {open ? (
            <X size={22} />
          ) : (
            <Menu size={22} />
          )}
        </button>
      </div>
    </header>
  );
}

/* =========================================================
   HERO
   ========================================================= */

function Hero({ setPage }) {
  const heroImage = hero;

  return (
    <section className="hero">
      <img
        src={heroImage}
        alt="Sunset reflected on a lake"
      />

      <div className="hero-shade" />

      <div className="hero-content">
        <p className="eyebrow">
          A VISUAL JOURNEY
        </p>

        <h1>
          Impression.Archive
        </h1>

        <p className="tagline">
          MOMENTS, PRESERVED.
        </p>

        <p className="hero-copy">
          A personal collection of places,
          people, light and everything in between.
        </p>

        <button
          className="outline-btn"
          onClick={() =>
            setPage("archive")
          }
          type="button"
        >
          Explore Archive
          <ArrowRight size={17} />
        </button>
      </div>

      <div className="hero-note">
        Some places.
        <br />
        Different feelings.
      </div>

      <div className="scroll-note">
        <span />
        SCROLL DOWN
      </div>
    </section>
  );
}

/* =========================================================
   PHOTO / VIDEO CARD
   ========================================================= */

function Card({
  item,
  onClick,
}) {
  return (
    <button
      className="photo-card"
      onClick={() =>
        onClick(item)
      }
      type="button"
    >
      <div className="photo-wrap">
        {item.kind === "video" ? (
          <video
            src={item.src}
            muted
            playsInline
            preload="metadata"
            draggable="false"
          />
        ) : (
          <img
            src={item.src}
            alt={item.title}
            draggable="false"
          />
        )}

        <span className="view-icon">
          {item.kind === "video" ? (
            <Play
              size={16}
              fill="currentColor"
            />
          ) : (
            "↗"
          )}
        </span>
      </div>

      <div className="card-info">
        <h3>
          {item.title}
        </h3>

        <p>
          {item.date ||
            "Date unavailable"}

          <span> · </span>

          {item.category}
        </p>
      </div>
    </button>
  );
}

/* =========================================================
   LATEST
   ========================================================= */

function Latest({
  photos,
  openViewer,
  setPage,
}) {
  const latest =
    photos.slice(0, 4);

  return (
    <section className="latest section">
      <div className="section-head">
        <div>
          <p className="eyebrow">
            LATEST
          </p>

          <h2>
            Latest Impressions
          </h2>
        </div>

        <button
          className="text-btn"
          onClick={() =>
            setPage("archive")
          }
          type="button"
        >
          View All
          <ArrowRight size={16} />
        </button>
      </div>

      <div className="latest-grid">
        {latest.length > 0 ? (
          latest.map((photo) => (
            <Card
              key={photo.id}
              item={photo}
              onClick={openViewer}
            />
          ))
        ) : (
          <div className="empty-state">
            <p>
              Add your first photo.
            </p>

            <span>
              Use the Admin Dashboard
              to upload media.
            </span>
          </div>
        )}
      </div>
    </section>
  );
}

/* =========================================================
   HOME
   ========================================================= */

function Home({
  setPage,
  openViewer,
  photos,
}) {
  return (
    <>
      <Hero
        setPage={setPage}
      />

      <Latest
        photos={photos}
        openViewer={openViewer}
        setPage={setPage}
      />

      <footer className="footer">
        <p className="quote">
          “Capturing what words cannot.”
        </p>

        <div className="footer-line" />

        <p className="footer-brand">
          IMPRESSION.ARCHIVE
        </p>

        <p className="footer-small">
          CAPTURE&nbsp;&nbsp;·&nbsp;&nbsp;
          ARCHIVE&nbsp;&nbsp;·&nbsp;&nbsp;
          SHARE&nbsp;&nbsp;·&nbsp;&nbsp;
          FOREVER
        </p>

        <div className="socials">
          <span>IG</span>
        </div>
      </footer>
    </>
  );
}

/* =========================================================
   ARCHIVE
   ========================================================= */

function Archive({
  openViewer,
  photos,
}) {
  const [filter, setFilter] =
    useState("All");
  const filters = useMemo(() => {
    const defaultFilters = [
      "All",
      "Photos",
      "Videos",
      "Nature",
      "Sky",
      "Street",
      "Photography",
      "Cars",
      "Devotional",
      "Beach",
      "Food",
    ];

    const mediaCategories = photos
      .map((photo) => photo.category)
      .filter(Boolean);

    return [
      ...new Set([
        ...defaultFilters,
        ...mediaCategories,
      ]),
    ];
  }, [photos]);

  const filtered = useMemo(() => {
    if (filter === "All") {
      return photos;
    }

    if (filter === "Photos") {
      return photos.filter(
        (photo) =>
          photo.kind === "photo"
      );
    }

    if (filter === "Videos") {
      return photos.filter(
        (photo) =>
          photo.kind === "video"
      );
    }

    return photos.filter(
      (photo) =>
        photo.category === filter
    );
  }, [photos, filter]);

  return (
    <main className="page archive-page">
      <div className="page-heading">
        <p className="eyebrow">
          THE ARCHIVE
        </p>

        <h1>
          A visual journey
          <br />
          through my lens.
        </h1>

        <p>
          Photographs, fragments and
          moments worth keeping.
        </p>
      </div>

      <div className="archive-controls">
        <div className="filters">
          {filters.map(
            (item) => (
              <button
                key={item}
                className={
                  filter === item
                    ? "selected"
                    : ""
                }
                onClick={() =>
                  setFilter(item)
                }
                type="button"
              >
                {item}
              </button>
            )
          )}
        </div>

        <span className="archive-count">
          {filtered.length}{" "}
          {filtered.length === 1
            ? "impression"
            : "impressions"}
        </span>
      </div>

      {filtered.length > 0 ? (
        <div className="archive-grid">
          {filtered.map(
            (photo) => (
              <Card
                key={photo.id}
                item={photo}
                onClick={openViewer}
              />
            )
          )}
        </div>
      ) : (
        <div className="empty-state">
          <p>
            No impressions yet.
          </p>
        </div>
      )}
    </main>
  );
}

/* =========================================================
   ABOUT
   ========================================================= */

function About() {
  return (
    <main className="about-page">
      <div className="about-layout">

        <section className="about-brand">
          <img
            src={logo}
            alt="Impression.Archive"
            className="about-logo-large"
            draggable="false"
          />

          <p className="about-brand-label">
            PERSONAL PHOTOGRAPHY ARCHIVE
          </p>

          <div className="about-brand-line" />

          <p className="about-brand-small">
            MOMENTS · PLACES · PEOPLE · FOREVER
          </p>
        </section>

        <section className="about-content">
          <p className="eyebrow">
            ABOUT THE ARCHIVE
          </p>

          <div className="about-heading-line" />

          <h1>
            More than
            <br />
            just photos.
          </h1>

          <p className="about-description">
            Impression.Archive is a personal
            collection of moments captured
            through my camera and phone —
            places, people, light, streets,
            skies, and everything that catches
            my eye.
          </p>

          <p className="about-description">
            It is a place to look back, relive,
            and share the beauty hidden in
            everyday moments.
          </p>

          <p className="about-quote">
            “Capturing what words cannot.”
          </p>

          <p className="signature">
            — Sai Haneesh
          </p>
        </section>
      </div>

      <div className="about-footer">
        <span>MOMENTS</span>
        <span>·</span>
        <span>PLACES</span>
        <span>·</span>
        <span>PEOPLE</span>
        <span>·</span>
        <span>FOREVER</span>
      </div>
    </main>
  );
}

/* =========================================================
   VIEWER
   ========================================================= */

function Viewer({
  item,
  close,
  next,
  prev,
}) {
  return (
    <div
      className="viewer"
      role="dialog"
      aria-modal="true"
    >
      <button
        className="viewer-close"
        onClick={close}
        aria-label="Close"
        type="button"
      >
        <X size={25} />
      </button>

      <button
        className="viewer-arrow left"
        onClick={prev}
        aria-label="Previous"
        type="button"
      >
        <ChevronLeft size={28} />
      </button>

      <div className="viewer-inner">
        {item.kind === "video" ? (
          <video
            src={item.src}
            controls
            autoPlay
            playsInline
            controlsList="nodownload"
          />
        ) : (
          <img
            src={item.src}
            alt={item.title}
            draggable="false"
          />
        )}

        <div className="viewer-details">
          <p className="eyebrow">
            {item.category}
          </p>

          <h2>
            {item.title}
          </h2>

          <p>
            {item.date ||
              "Date unavailable"}

            <span> · </span>

            {item.meta}
          </p>
          {item.description && (
  <p className="viewer-description">
    {item.description}
  </p>
)}
        </div>
      </div>

      <button
        className="viewer-arrow right"
        onClick={next}
        aria-label="Next"
        type="button"
      >
        <ChevronRight size={28} />
      </button>
    </div>
  );
}

/* =========================================================
   ADMIN LOGIN
   ========================================================= */

function AdminLogin({
  onLogin,
  onBack,
}) {
  const [email, setEmail] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const handleLogin = async (event) => {
    event.preventDefault();

    setLoading(true);
    setError("");

    const {
      data,
      error,
    } =
      await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    if (data?.user) {
      onLogin(data.user);
    }

    setLoading(false);
  };

  return (
    <main className="admin-login-page">
      <div className="admin-login-card">
        <button
          className="admin-back"
          onClick={onBack}
          type="button"
        >
          ← Back
        </button>

        <p className="eyebrow">
          PRIVATE ACCESS
        </p>

        <h1>
          Admin Login
        </h1>

        <p className="admin-login-description">
          Sign in to manage the
          Impression.Archive collection.
        </p>

        <form onSubmit={handleLogin}>
          <label>
            Email
          </label>

          <input
            type="email"
            value={email}
            onChange={(event) =>
              setEmail(event.target.value)
            }
            placeholder="Admin email"
            autoComplete="email"
            required
          />

          <label>
            Password
          </label>

          <input
            type="password"
            value={password}
            onChange={(event) =>
              setPassword(event.target.value)
            }
            placeholder="Password"
            autoComplete="current-password"
            required
          />

          {error && (
            <p className="admin-error">
              {error}
            </p>
          )}

          <button
            className="admin-login-button"
            type="submit"
            disabled={loading}
          >
            {loading
              ? "Signing in..."
              : "Sign In"}
          </button>
        </form>
      </div>
    </main>
  );
}

/* =========================================================
   ADMIN UPLOAD PANEL
   ========================================================= */

function AdminUploadPanel({
  user,
  mediaType,
  onUploaded,
  onCancel,
}) {
  const inputRef = useRef(null);

  const [selectedMediaType, setSelectedMediaType] =
    useState(mediaType);

  const [files, setFiles] =
    useState([]);

  const [title, setTitle] =
    useState("");

  const [description, setDescription] =
    useState("");

  const [category, setCategory] =
    useState("Photography");

  const [uploading, setUploading] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");

  const [previewUrls, setPreviewUrls] =
    useState([]);

  const accept =
    selectedMediaType === "photo"
      ? "image/jpeg,image/png,image/webp"
      : "video/mp4,video/webm,video/quicktime";

  /* =======================================================
     CREATE PREVIEW URLS
     ======================================================= */

  useEffect(() => {
    if (!files.length) {
      setPreviewUrls([]);
      return;
    }

    const urls =
      files.map((file) =>
        URL.createObjectURL(file)
      );

    setPreviewUrls(urls);

    return () => {
      urls.forEach((url) =>
        URL.revokeObjectURL(url)
      );
    };
  }, [files]);

  /* =======================================================
   PASTE COPIED PHOTO
   ======================================================= */

useEffect(() => {
  if (selectedMediaType !== "photo") {
    return;
  }

  const handlePaste = (event) => {
    const items = Array.from(
      event.clipboardData?.items || []
    );

    const imageItems = items.filter((item) =>
      item.type.startsWith("image/")
    );

    if (!imageItems.length) {
      return;
    }

    const pastedFiles = imageItems
      .map((item) => item.getAsFile())
      .filter(Boolean)
      .map((file, index) => {
        const extension =
          file.type.split("/")[1] || "png";

        return new File(
          [file],
          `Pasted Photo ${Date.now()}-${index}.${extension}`,
          {
            type: file.type,
            lastModified:
              file.lastModified || Date.now(),
          }
        );
      });

    if (!pastedFiles.length) {
      return;
    }

    event.preventDefault();

    // Replace the previous selected photo
    // with the newly pasted photo
    setFiles(pastedFiles);

    setError("");

    setMessage(
      pastedFiles.length === 1
        ? "Photo pasted successfully."
        : `${pastedFiles.length} photos pasted successfully.`
    );

    if (pastedFiles.length === 1) {
      const cleanName =
        pastedFiles[0].name.replace(
          /\.[^/.]+$/,
          ""
        );

      setTitle(makeTitle(cleanName));
      setCategory(getCategory(cleanName));
    }

    console.log(
      "Pasted photo:",
      pastedFiles[0]
    );
  };

  // Listen globally so Cmd + V works
  // regardless of where the page is focused
  window.addEventListener(
    "paste",
    handlePaste
  );

  return () => {
    window.removeEventListener(
      "paste",
      handlePaste
    );
  };
}, [selectedMediaType]);

  /* =======================================================
     CHANGE TYPE
     ======================================================= */

  const handleMediaTypeChange = (
    event
  ) => {
    const newType =
      event.target.value;

    setSelectedMediaType(newType);

    setFiles([]);
    setPreviewUrls([]);
    setMessage("");
    setError("");

    setTitle("");
    setDescription("");
    setCategory("Photography");

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  /* =======================================================
     CHOOSE FILES
     ======================================================= */

  const chooseFiles = () => {
    inputRef.current?.click();
  };

  /* =======================================================
     FILE CHANGE
     ======================================================= */

  const handleFileChange = (event) => {
    const selectedFiles =
      Array.from(
        event.target.files || []
      );

    setFiles(selectedFiles);
    setError("");
    setMessage("");

    if (
      selectedFiles.length === 1
    ) {
      const cleanName =
        selectedFiles[0].name.replace(
          /\.[^/.]+$/,
          ""
        );

      setTitle(
        makeTitle(cleanName)
      );

      setCategory(
        getCategory(cleanName)
      );
    }
  };

  /* =======================================================
     REMOVE FILE
     ======================================================= */

  const removeFile = (index) => {
    setFiles((current) =>
      current.filter(
        (_, fileIndex) =>
          fileIndex !== index
      )
    );
  };

  /* =======================================================
     UPLOAD FILES
     ======================================================= */

  const uploadFiles = async () => {
    if (!files.length) {
      setError(
        `Please select at least one ${
          selectedMediaType === "photo"
            ? "photo"
            : "video"
        }.`
      );

      return;
    }

    setUploading(true);
    setError("");
    setMessage("");

    let uploadedCount = 0;

    try {
      for (const file of files) {
        const extension =
          file.name
            .split(".")
            .pop()
            ?.toLowerCase() || "file";

        const baseName =
          file.name
            .replace(
              /\.[^/.]+$/,
              ""
            )
            .replace(
              /[^a-zA-Z0-9-_]/g,
              "-"
            );

        const uniqueName =
          `${Date.now()}-${Math.random()
            .toString(36)
            .slice(2, 8)}-${baseName}.${extension}`;

        const storagePath =
          `${selectedMediaType}s/${uniqueName}`;

        let captureDate = null;

        if (selectedMediaType === "photo") {
          captureDate =
            await readFileCaptureDate(
              file
            );
        }

        if (!captureDate) {
          captureDate =
            new Date(
              file.lastModified
            );
        }

        const {
          error: uploadError,
        } =
          await supabase.storage
            .from(STORAGE_BUCKET)
            .upload(
              storagePath,
              file,
              {
                cacheControl: "3600",
                upsert: false,
                contentType:
                  file.type,
              }
            );

        if (uploadError) {
          throw uploadError;
        }

        const {
          data: publicUrlData,
        } =
          supabase.storage
            .from(STORAGE_BUCKET)
            .getPublicUrl(
              storagePath
            );

        const publicUrl =
          publicUrlData?.publicUrl;

        if (!publicUrl) {
          throw new Error(
            "Could not create media URL."
          );
        }

        const {
          error: insertError,
        } =
          await supabase
            .from("media")
            .insert({
              title:
                title.trim() ||
                makeTitle(
                  file.name.replace(
                    /\.[^/.]+$/,
                    ""
                  )
                ),

              description:
                description.trim() ||
                null,

              file_path:
                storagePath,

              media_type:
                selectedMediaType,

              capture_date:
                captureDate
                  ? new Date(
                      captureDate
                    ).toISOString()
                  : null,

              category:
                category.trim() ||
                "Photography",
            });

        if (insertError) {
          await supabase.storage
            .from(STORAGE_BUCKET)
            .remove([
              storagePath,
            ]);

          throw insertError;
        }

        uploadedCount += 1;

        setMessage(
          `Uploaded ${uploadedCount} of ${files.length}...`
        );
      }

      setMessage(
        `${uploadedCount} ${
          selectedMediaType === "photo"
            ? uploadedCount === 1
              ? "photo"
              : "photos"
            : uploadedCount === 1
              ? "video"
              : "videos"
        } uploaded successfully.`
      );

      setFiles([]);
      setPreviewUrls([]);

      setTitle("");
      setDescription("");
      setCategory("Photography");

      if (inputRef.current) {
        inputRef.current.value = "";
      }

      await onUploaded();

    } catch (uploadError) {
      console.error(
        "Upload error:",
        uploadError
      );

      setError(
        uploadError?.message ||
          "Something went wrong while uploading."
      );

    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="admin-upload-panel">

      <div className="admin-upload-header">

        <div>

          <p className="eyebrow">
            {selectedMediaType === "photo"
              ? "PHOTO COLLECTION"
              : "VIDEO COLLECTION"}
          </p>

          <h2>
            Add{" "}
            {selectedMediaType === "photo"
              ? "Photos"
              : "Videos"}
          </h2>

        </div>

        <button
          className="admin-upload-close"
          onClick={onCancel}
          type="button"
          aria-label="Close"
        >
          <X size={22} />
        </button>

      </div>

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple
        onChange={handleFileChange}
        hidden
      />

      {/* =================================================
          PHOTO / VIDEO PREVIEW AREA
          ================================================= */}

      <button
        className={`admin-file-picker ${
          files.length > 0
            ? "has-preview"
            : ""
        }`}
        onClick={chooseFiles}
        type="button"
        disabled={uploading}
      >

        {files.length === 0 ? (
          <>
            {selectedMediaType === "photo" ? (
              <Image size={28} />
            ) : (
              <Video size={28} />
            )}

            <strong>
              Choose{" "}
              {selectedMediaType === "photo"
                ? "Photos"
                : "Videos"}
            </strong>

            <span>
              {selectedMediaType === "photo"
                ? "Select multiple files · or paste a copied photo"
                : "Select multiple files"}
            </span>
          </>
        ) : (
          <>

            <div
              className={
                files.length === 1
                  ? "admin-file-preview-single"
                  : "admin-file-preview-grid"
              }
            >

              {previewUrls.map(
                (url, index) => (
                  <div
                    className="admin-file-preview-item"
                    key={url}
                  >

                    {selectedMediaType === "photo" ? (
                      <img
                        src={url}
                        alt={
                          files[index]?.name ||
                          "Selected photo"
                        }
                      />
                    ) : (
                      <video
                        src={url}
                        muted
                        playsInline
                        preload="metadata"
                      />
                    )}

                  </div>
                )
              )}

            </div>

            <div className="admin-preview-overlay">

              <strong>
                {files.length === 1
                  ? selectedMediaType === "photo"
                    ? "Photo Selected"
                    : "Video Selected"
                  : `${files.length} ${
                      selectedMediaType === "photo"
                        ? "Photos"
                        : "Videos"
                    } Selected`}
              </strong>

              <span>
                Click to change selection
              </span>

            </div>

          </>
        )}

      </button>

      {/* =================================================
          SELECTED FILES
          ================================================= */}

      {files.length > 0 && (
        <div className="admin-selected-files">

          <div className="admin-selected-heading">
            <span>
              {files.length} selected
            </span>
          </div>

          {files.map(
            (file, index) => (
              <div
                className="admin-file-row"
                key={`${file.name}-${index}`}
              >

                <div>

                  <strong>
                    {file.name}
                  </strong>

                  <span>
                    {(
                      file.size /
                      1024 /
                      1024
                    ).toFixed(2)}{" "}
                    MB
                  </span>

                </div>

                <button
                  onClick={() =>
                    removeFile(index)
                  }
                  type="button"
                  disabled={uploading}
                  aria-label="Remove file"
                >
                  <Trash2 size={17} />
                </button>

              </div>
            )
          )}

        </div>
      )}

      {/* =================================================
          FIELDS
          ================================================= */}

      <div className="admin-upload-fields">

        <label>
          Title
        </label>

        <input
          type="text"
          value={title}
          onChange={(event) =>
            setTitle(
              event.target.value
            )
          }
          placeholder="Impression title"
          disabled={uploading}
        />

        <label>
          Description
        </label>

        <textarea
          value={description}
          onChange={(event) =>
            setDescription(
              event.target.value
            )
          }
          placeholder="Optional description"
          rows={4}
          disabled={uploading}
        />

        {/* =================================================
            TYPE
            ================================================= */}

        <label>
          Type
        </label>

        <select
          value={selectedMediaType}
          onChange={
            handleMediaTypeChange
          }
          disabled={uploading}
        >
          <option value="photo">
            Photo
          </option>

          <option value="video">
            Video
          </option>
        </select>

        {/* =================================================
            CATEGORY
            ================================================= */}

        <label>
          Category
        </label>

        <input
          type="text"
          list="category-suggestions"
          value={category}
          onChange={(event) =>
            setCategory(
              event.target.value
            )
          }
          placeholder="Enter category"
          disabled={uploading}
        />

        <datalist id="category-suggestions">
          {CATEGORY_SUGGESTIONS.map(
            (item) => (
              <option
                key={item}
                value={item}
              />
            )
          )}
        </datalist>

      </div>

      {/* =================================================
          MESSAGE
          ================================================= */}

      {message && (
        <p className="admin-upload-message">
          {message}
        </p>
      )}

      {error && (
        <p className="admin-error">
          {error}
        </p>
      )}

      {/* =================================================
          UPLOAD BUTTON
          ================================================= */}

      <button
        className="admin-login-button admin-upload-button"
        onClick={uploadFiles}
        disabled={
          uploading ||
          files.length === 0
        }
        type="button"
      >

        {uploading ? (
          "Uploading..."
        ) : (
          <>
            <Upload size={16} />

            Upload{" "}
            {selectedMediaType === "photo"
              ? "Photos"
              : "Videos"}
          </>
        )}

      </button>

    </div>
  );
}

/* =========================================================
   MANAGE ARCHIVE
   ========================================================= */

function ManageArchive({
  onBack,
  onMediaChanged,
}) {
  const [media, setMedia] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [search, setSearch] = useState("");

  const [editingId, setEditingId] = useState(null);

  const [editForm, setEditForm] = useState({
    title: "",
    description: "",
    category: "",
  });

  const loadMedia = async () => {
    setLoading(true);

    try {
      const {
        data,
        error,
      } = await supabase
        .from("media")
        .select(
          "created_at, title, description, file_path, media_type, capture_date, category"
        )
        .order(
          "capture_date",
          {
            ascending: false,
            nullsFirst: false,
          }
        );

      if (error) {
        console.error(
          "Could not load archive:",
          error
        );

        return;
      }

      setMedia(data || []);

    } catch (error) {
      console.error(
        "Could not load archive:",
        error
      );

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMedia();
  }, []);

  const startEditing = (item) => {
    setEditingId(item.file_path);
    setEditForm({
      title: item.title || "",
      description:
        item.description || "",
      category:
        item.category ||
        "Photography",
    });
  };

  const cancelEditing = () => {
    setEditingId(null);

    setEditForm({
      title: "",
      description: "",
      category: "",
    });
  };

  const saveChanges = async (filePath) => {
    setSavingId(filePath);

    try {
      const {
        error,
      } = await supabase
        .from("media")
        .update({
          title:
            editForm.title.trim() ||
            "Untitled Impression",

          description:
            editForm.description.trim(),

          category:
            editForm.category.trim() ||
            "Photography",
        })
        .eq("file_path", filePath);

      if (error) {
        console.error(
          "Could not update media:",
          error
        );

        alert(
          "Could not update this impression."
        );

        return;
      }

      cancelEditing();

      await loadMedia();
      await onMediaChanged();

    } catch (error) {
      console.error(
        "Could not update media:",
        error
      );

      alert(
        "Could not update this impression."
      );

    } finally {
      setSavingId(null);
    }
  };

  const deleteMedia = async (item) => {
    const confirmed =
      window.confirm(
        `Delete "${item.title || "this impression"}"?\n\nThis will permanently remove the file and its archive record.`
      );

    if (!confirmed) {
      return;
    }

    setDeletingId(item.file_path);

    try {
      const {
        error: storageError,
      } = await supabase.storage
        .from(STORAGE_BUCKET)
        .remove([
          item.file_path,
        ]);

      if (storageError) {
        console.error(
          "Could not delete storage file:",
          storageError
        );

        alert(
          "Could not delete the storage file."
        );

        return;
      }

      const {
        error: databaseError,
      } = await supabase
        .from("media")
        .delete()
        .eq("file_path", item.file_path);

      if (databaseError) {
        console.error(
          "Could not delete database record:",
          databaseError
        );

        alert(
          "The file was removed, but the archive record could not be deleted."
        );

        return;
      }

      setMedia((current) =>
        current.filter(
          (mediaItem) =>
            mediaItem.file_path !== item.file_path
        )
      );

      await onMediaChanged();

    } catch (error) {
      console.error(
        "Could not delete media:",
        error
      );

      alert(
        "Could not delete this impression."
      );

    } finally {
      setDeletingId(null);
    }
  };

  const filteredMedia =
    media.filter((item) => {
      const query =
        search.trim().toLowerCase();

      if (!query) {
        return true;
      }

      return (
        item.title
          ?.toLowerCase()
          .includes(query) ||
        item.description
          ?.toLowerCase()
          .includes(query) ||
        item.category
          ?.toLowerCase()
          .includes(query) ||
        item.file_path
          ?.toLowerCase()
          .includes(query)
      );
    });

  return (
    <section className="manage-archive">

      <button
        className="admin-back"
        onClick={onBack}
        type="button"
      >
        ← Back to Dashboard
      </button>

      <p className="eyebrow">
        ARCHIVE MANAGEMENT
      </p>

      <h1>
        Manage Archive
      </h1>

      <p className="manage-subtitle">
        Edit or remove your uploaded
        impressions.
      </p>

      <div className="manage-toolbar">

        <div className="manage-search">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search archive..."
            value={search}
            onChange={(event) =>
              setSearch(
                event.target.value
              )
            }
          />
        </div>

        <button
          type="button"
          onClick={loadMedia}
          disabled={loading}
        >
          Refresh
        </button>

      </div>

      {loading ? (
        <div className="manage-empty">
          Loading archive...
        </div>
      ) : filteredMedia.length === 0 ? (
        <div className="manage-empty">
          {search
            ? "No matching impressions found."
            : "No uploaded impressions yet."}
        </div>
      ) : (
        <div className="manage-list">

          {filteredMedia.map(
            (item) => {

              const {
                data:
                  publicUrlData,
              } =
                supabase.storage
                  .from(
                    STORAGE_BUCKET
                  )
                  .getPublicUrl(
                    item.file_path
                  );

              const publicUrl =
                publicUrlData?.publicUrl ||
                "";

              const isEditing =
                editingId === item.file_path;

              const isSaving =
                savingId === item.file_path;

              const isDeleting =
                deletingId === item.file_path;

              return (
                <article
                  className="manage-card"
                  key={item.file_path}
                >

                  <div className="manage-preview">

                    {item.media_type ===
                    "video" ? (
                      <video
                        src={publicUrl}
                        controls
                        preload="metadata"
                      />
                    ) : (
                      <img
                        src={publicUrl}
                        alt={
                          item.title ||
                          "Archive impression"
                        }
                      />
                    )}

                  </div>

                  <div className="manage-info">

                    {isEditing ? (
                      <>
                        <label>
                          Title
                        </label>

                        <input
                          type="text"
                          value={
                            editForm.title
                          }
                          onChange={(
                            event
                          ) =>
                            setEditForm(
                              (current) => ({
                                ...current,
                                title:
                                  event.target
                                    .value,
                              })
                            )
                          }
                        />

                        <label>
                          Description
                        </label>

                        <textarea
                          value={
                            editForm.description
                          }
                          onChange={(
                            event
                          ) =>
                            setEditForm(
                              (current) => ({
                                ...current,
                                description:
                                  event.target
                                    .value,
                              })
                            )
                          }
                        />

                        <label>
                          Category
                        </label>

                        <input
                          type="text"
                          list="edit-category-suggestions"
                          value={
                            editForm.category
                          }
                          onChange={(
                            event
                          ) =>
                            setEditForm(
                              (current) => ({
                                ...current,
                                category:
                                  event.target
                                    .value,
                              })
                            )
                          }
                          placeholder="Enter category"
                        />

                        <datalist id="edit-category-suggestions">
                          {CATEGORY_SUGGESTIONS.map(
                            (categoryItem) => (
                              <option
                                key={categoryItem}
                                value={categoryItem}
                              />
                            )
                          )}
                        </datalist>

                        <div className="manage-actions">

                          <button
                            type="button"
                            onClick={() =>
                              saveChanges(
                                item.file_path
                              )
                            }
                            disabled={
                              isSaving
                            }
                          >
                            {isSaving
                              ? "Saving..."
                              : "Save Changes"}
                          </button>

                          <button
                            type="button"
                            onClick={
                              cancelEditing
                            }
                            disabled={
                              isSaving
                            }
                          >
                            Cancel
                          </button>

                        </div>
                      </>
                    ) : (
                      <>
                        <h2>
                          {item.title ||
                            "Untitled Impression"}
                        </h2>

                        <p>
                          {item.description ||
                            "No description"}
                        </p>

                        <div className="manage-meta">

                          <span>
                            {item.category ||
                              "Photography"}
                          </span>

                          <span>
                            {item.media_type ===
                            "video"
                              ? "Video"
                              : "Photo"}
                          </span>

                        </div>

                        <div className="manage-actions">

                          <button
                            type="button"
                            onClick={() =>
                              startEditing(
                                item
                              )
                            }
                            disabled={
                              isDeleting
                            }
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            className="manage-delete"
                            onClick={() =>
                              deleteMedia(
                                item
                              )
                            }
                            disabled={
                              isDeleting
                            }
                          >
                            {isDeleting
                              ? "Deleting..."
                              : "Delete"}
                          </button>

                        </div>
                      </>
                    )}

                  </div>

                </article>
              );
            }
          )}

        </div>
      )}

    </section>
  );
}

/* =========================================================
   ADMIN DASHBOARD
   ========================================================= */

function AdminDashboard({
  user,
  onLogout,
  onMediaChanged,
}) {
  const [uploadType, setUploadType] =
    useState(null);

  const adminEmail =
    user?.email || "Admin";

  return (
    <main className="admin-dashboard-page">

      <div className="admin-dashboard">

        <div className="admin-topbar">

          <div className="admin-topbar-brand">
            <span>IMPRESSION.ARCHIVE</span>
          </div>

          <div className="admin-profile">

            <div className="admin-profile-avatar">
              {adminEmail
                .charAt(0)
                .toUpperCase()}
            </div>

            <div className="admin-profile-info">
              <strong>Admin</strong>

              <span>
                {adminEmail}
              </span>
            </div>

          </div>

        </div>

        {!uploadType ? (
          <>

            <div className="admin-dashboard-heading">

              <div>
                <p className="eyebrow">
                  PRIVATE DASHBOARD
                </p>

                <h1>
                  Admin Dashboard
                </h1>

                <p className="admin-dashboard-subtitle">
                  Manage your photography
                  archive from one place.
                </p>
              </div>

            </div>

            <div className="admin-dashboard-actions">

              <button
                type="button"
                onClick={() =>
                  setUploadType("photo")
                }
                className="admin-action-card"
              >

                <div className="admin-action-number">
                  01
                </div>

                <div className="admin-action-content">

                  <span className="admin-action-label">
                    COLLECTION
                  </span>

                  <h2>
                    Add Photos
                  </h2>

                  <p>
                    Upload new photographs
                    to your archive.
                  </p>

                </div>

                <span className="admin-action-arrow">
                  ↗
                </span>

              </button>

              <button
                type="button"
                onClick={() =>
                  setUploadType("video")
                }
                className="admin-action-card"
              >

                <div className="admin-action-number">
                  02
                </div>

                <div className="admin-action-content">

                  <span className="admin-action-label">
                    COLLECTION
                  </span>

                  <h2>
                    Add Videos
                  </h2>

                  <p>
                    Add moving moments
                    to your collection.
                  </p>

                </div>

                <span className="admin-action-arrow">
                  ↗
                </span>

              </button>

              <button
                type="button"
                onClick={() =>
                  setUploadType("manage")
                }
                className="admin-action-card"
              >

                <div className="admin-action-number">
                  03
                </div>

                <div className="admin-action-content">

                  <span className="admin-action-label">
                    MANAGEMENT
                  </span>

                  <h2>
                    Manage Archive
                  </h2>

                  <p>
                    Edit, search or remove
                    existing impressions.
                  </p>

                </div>

                <span className="admin-action-arrow">
                  ↗
                </span>

              </button>

            </div>

            <div className="admin-dashboard-footer">

              <button
                className="admin-logout"
                onClick={onLogout}
                type="button"
              >
                Sign Out
              </button>

              <span>
                ADMIN ACCESS
              </span>

            </div>

          </>

        ) : uploadType === "manage" ? (

          <ManageArchive
            onBack={() =>
              setUploadType(null)
            }
            onMediaChanged={
              onMediaChanged
            }
          />

        ) : (

          <AdminUploadPanel
            user={user}
            mediaType={uploadType}
            onUploaded={async () => {
              await onMediaChanged();
            }}
            onCancel={() =>
              setUploadType(null)
            }
          />

        )}

      </div>

    </main>
  );
}

/* =========================================================
   LOAD SUPABASE MEDIA
   ========================================================= */

async function loadSupabaseMedia() {
  const {
    data,
    error,
  } = await supabase
    .from("media")
    .select(
      "created_at, title, description, file_path, media_type, capture_date, category"
    )
    .order(
      "capture_date",
      {
        ascending: false,
        nullsFirst: false,
      }
    );

  if (error) {
    console.error(
      "Could not load Supabase media:",
      error
    );

    return [];
  }

  return (data || []).map(
    (item) => {

      const {
        data: publicUrlData,
      } =
        supabase.storage
          .from(STORAGE_BUCKET)
          .getPublicUrl(
            item.file_path
          );

      const dateValue =
        item.capture_date ||
        item.created_at;

      return {
        id: `supabase-${item.file_path}`,

        databaseId:
          item.file_path,

        src:
          publicUrlData?.publicUrl ||
          "",

        fileName:
          item.file_path
            ?.split("/")
            .pop() ||
          "",

        title:
          item.title ||
          "Untitled Impression",

        description:
          item.description ||
          "",

        category:
          item.category ||
          "Photography",

        kind:
          item.media_type === "video"
            ? "video"
            : "photo",

        date:
          formatDate(dateValue),

        sortDate:
          dateValue
            ? new Date(
                dateValue
              ).getTime()
            : 0,

        meta:
          "Personal Archive",

        source:
          "supabase",
      };
    }
  );
}

/* =========================================================
   MAIN APP
   ========================================================= */

export default function App() {
  const [page, setPage] =
    useState("home");

  const [selected, setSelected] =
    useState(null);

  const [media, setMedia] =
    useState(createInitialMedia());

  const [adminUser, setAdminUser] =
    useState(null);

  const [mediaLoading, setMediaLoading] =
    useState(false);

  /* =======================================================
     ADMIN AUTH LOADING
     ======================================================= */

  const [authLoading, setAuthLoading] =
    useState(true);

  /* =======================================================
     ADMIN URL
     ======================================================= */

  const isAdminPage =
    window.location.pathname
      .replace(/\/+$/, "") === "/admin";

  /* =======================================================
     LOAD MEDIA
     ======================================================= */

  const refreshMedia = async () => {
    setMediaLoading(true);

    try {
      const initialLocalMedia =
        createInitialMedia();

      const localMedia =
        await Promise.all(
          initialLocalMedia.map(
            async (item) => {

              if (
                item.kind === "video"
              ) {
                return {
                  ...item,
                  date: "Video",
                  sortDate: 0,
                };
              }

              const captureDate =
                await readCaptureDate(
                  item.src
                );

              return {
                ...item,

                date:
                  formatDate(
                    captureDate
                  ),

                sortDate:
                  captureDate
                    ? new Date(
                        captureDate
                      ).getTime()
                    : 0,
              };
            }
          )
        );

      const supabaseMedia =
        await loadSupabaseMedia();

      const combined = [
        ...localMedia,
        ...supabaseMedia,
      ];

      combined.sort(
        (a, b) =>
          (b.sortDate || 0) -
          (a.sortDate || 0)
      );

      setMedia(combined);

    } catch (error) {
      console.error(
        "Could not refresh media:",
        error
      );

    } finally {
      setMediaLoading(false);
    }
  };

  /* =======================================================
     CHECK EXISTING SUPABASE LOGIN
     ======================================================= */

  useEffect(() => {
    let mounted = true;

    async function checkSession() {
      try {
        const {
          data,
          error,
        } =
          await supabase.auth.getSession();

        if (error) {
          console.error(
            "Could not check admin session:",
            error
          );

          if (mounted) {
            setAdminUser(null);
          }

          return;
        }

        if (mounted) {
          setAdminUser(
            data?.session?.user || null
          );
        }

      } catch (error) {
        console.error(
          "Could not check admin session:",
          error
        );

        if (mounted) {
          setAdminUser(null);
        }

      } finally {
        if (mounted) {
          setAuthLoading(false);
        }
      }
    }

    checkSession();

    const {
      data: authListener,
    } =
      supabase.auth.onAuthStateChange(
        (_event, session) => {
          if (mounted) {
            setAdminUser(
              session?.user || null
            );

            setAuthLoading(false);
          }
        }
      );

    return () => {
      mounted = false;

      authListener.subscription.unsubscribe();
    };
  }, []);

  /* =======================================================
     PREVENT IMAGE / VIDEO CONTEXT MENU
     ======================================================= */

  useEffect(() => {
    const handleContextMenu = (event) => {
      if (event.target.closest("img, video")) {
        event.preventDefault();
      }
    };

    const handleDragStart = (event) => {
      if (event.target.closest("img, video")) {
        event.preventDefault();
      }
    };

    document.addEventListener(
      "contextmenu",
      handleContextMenu
    );

    document.addEventListener(
      "dragstart",
      handleDragStart
    );

    return () => {
      document.removeEventListener(
        "contextmenu",
        handleContextMenu
      );

      document.removeEventListener(
        "dragstart",
        handleDragStart
      );
    };
  }, []);

  /* =======================================================
     LOAD MEDIA
     ======================================================= */

  useEffect(() => {
    refreshMedia();
  }, []);

  /* =======================================================
     REALTIME MEDIA UPDATES
     ======================================================= */

  useEffect(() => {
    const channel = supabase
      .channel("media-realtime")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "media",
        },
        () => {
          refreshMedia();
        }
      )
      .subscribe((status) => {
        console.log(
          "Media realtime status:",
          status
        );
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  /* =======================================================
     MEDIA COLLECTION
     ======================================================= */

  const photos = useMemo(
    () => media,
    [media]
  );

  /* =======================================================
     VIEWER
     ======================================================= */

  const openViewer = (item) => {
    setSelected(item);
  };

  const index = selected
    ? photos.findIndex(
        (photo) =>
          photo.id === selected.id
      )
    : -1;

  const next = () => {
    if (!photos.length) {
      return;
    }

    setSelected(
      photos[
        (index + 1) %
          photos.length
      ]
    );
  };

  const prev = () => {
    if (!photos.length) {
      return;
    }

    setSelected(
      photos[
        (index - 1 + photos.length) %
          photos.length
      ]
    );
  };

  /* =======================================================
     RENDER
     ======================================================= */

  return (
    <div className="app">

      {/* =================================================
          ADMIN AREA
          ================================================= */}

      {isAdminPage ? (

        authLoading ? (

          <main className="admin-login-page">
            <div className="admin-login-card">
              <p className="eyebrow">
                PRIVATE ACCESS
              </p>

              <h1>
                Loading...
              </h1>

              <p className="admin-login-description">
                Checking admin session.
              </p>
            </div>
          </main>

        ) : adminUser ? (

          <AdminDashboard
            user={adminUser}
            onLogout={async () => {
              await supabase.auth.signOut();
              setAdminUser(null);
            }}
            onMediaChanged={
              refreshMedia
            }
          />

        ) : (

          <AdminLogin
            onLogin={(user) =>
              setAdminUser(user)
            }
            onBack={() => {
              window.location.href = "/";
            }}
          />

        )

      ) : (

        /* =================================================
           PUBLIC WEBSITE
           ================================================= */

        <>
          <Navbar
            page={page}
            setPage={setPage}
          />

          {page === "home" && (
            <Home
              setPage={setPage}
              openViewer={openViewer}
              photos={photos}
            />
          )}

          {page === "archive" && (
            <Archive
              openViewer={openViewer}
              photos={photos}
            />
          )}

          {page === "about" && (
            <About />
          )}

          {selected && (
            <Viewer
              item={selected}
              close={() =>
                setSelected(null)
              }
              next={next}
              prev={prev}
            />
          )}

          {mediaLoading && (
            <div
              style={{
                position: "fixed",
                bottom: "20px",
                right: "20px",
                zIndex: 50,
                fontSize: "11px",
                letterSpacing: "1px",
                opacity: 0.6,
              }}
            >
              Updating archive...
            </div>
          )}
        </>
      )}

    </div>
  );
}