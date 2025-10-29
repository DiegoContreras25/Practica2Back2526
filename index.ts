import express, { type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import axios, { AxiosError } from "axios";

type RotationType = "CAV" | "CLV";
type VideoFormat = "NTSC" | "PAL";

interface LD {
  id: number;
  filmName: string;
  rotationType: RotationType;
  region: string;
  lenghtMinutes: number;
  videoFormat: VideoFormat;
}

let lds: LD[] = [
  {
    id: 1,
    filmName: "name1",
    rotationType: "CLV",
    region: "ESP",
    lenghtMinutes: 123,
    videoFormat: "NTSC",
  },
  {
    id: 2,
    filmName: "name2",
    rotationType: "CAV",
    region: "USA",
    lenghtMinutes: 99,
    videoFormat: "PAL",
  },
];

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

const validateLD = (data: Partial<LD>): data is Omit<LD, "id"> => {
  const validRotation = data.rotationType === "CAV" || data.rotationType === "CLV";
  const validVideo = data.videoFormat === "NTSC" || data.videoFormat === "PAL";

  return (
    typeof data.filmName === "string" &&
    typeof data.region === "string" &&
    typeof data.lenghtMinutes === "number" &&
    validRotation &&
    validVideo
  );
};
const isRotationType = (value: unknown): value is RotationType =>
  value === "CAV" || value === "CLV";

const isVideoFormat = (value: unknown): value is VideoFormat =>
  value === "NTSC" || value === "PAL";

const validatePartialLD = (data: Partial<LD>): boolean => {
  if (data.filmName && typeof data.filmName !== "string") return false;
  if (data.region && typeof data.region !== "string") return false;
  if (data.lenghtMinutes && typeof data.lenghtMinutes !== "number") return false;
  if (data.rotationType && !isRotationType(data.rotationType)) return false;
  if (data.videoFormat && !isVideoFormat(data.videoFormat)) return false;
  return true;
};

const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  console.error("Error detectado:", err.message);
  res.status(500).json({
    error: "Error interno del servidor",
    detail: err.message,
  });
};

// GET raíz
app.get("/", (_req: Request, res: Response): void => {
  res.send("✅ Servidor operativo correctamente.");
});

// GET todos los LDs
app.get("/ld", (_req: Request, res: Response): void => {
  res.json(lds);
});

// GET por ID
app.get("/ld/:id", (req: Request, res: Response): void => {
  const id = Number(req.params.id);
  const disco = lds.find((p) => p.id === id);
  if (!disco) {
    res.status(404).json({ error: "Disco no encontrado" });
    return;
  }
  res.json(disco);
});

// POST nuevo LD
app.post("/ld", (req: Request, res: Response): void => {
  try {
    const body: Partial<LD> = req.body;

    if (!validateLD(body)) {
      res.status(400).json({ error: "Datos inválidos" });
      return;
    }

    const newLD: LD = {
      id: Date.now(),
      ...body,
    };

    lds.push(newLD);
    res.status(201).json(newLD);
  } catch (err) {
    const error = err as Error;
    res.status(500).json({ error: "Error al crear el disco", detail: error.message });
  }
});

// PUT actualizar LD
app.put("/ld/:id", (req: Request, res: Response): void => {
  try {
    const id = Number(req.params.id);
    const index = lds.findIndex((p) => p.id === id);

    if (index === -1) {
      res.status(404).json({ error: "Disco no encontrado" });
      return;
    }

    const body: Partial<LD> = req.body;
     if (!validatePartialLD(body)) {
      res.status(400).json({ error: "Datos inválidos" });
      return;
    }
    lds[index] = { ...lds[index], ...req.body };
    res.json({ message: "✅ Disco actualizado correctamente", data: lds[index] });
  } catch (err) {
    const error = err as Error;
    res.status(500).json({ error: "Error al actualizar el disco", detail: error.message });
  }
});

// DELETE eliminar LD
app.delete("/ld/:id", (req: Request, res: Response): void => {
  try {
    const id = Number(req.params.id);
    const exists = lds.some((p) => p.id === id);

    if (!exists) {
      res.status(404).json({ error: "Disco no encontrado" });
      return;
    }

    lds = lds.filter((p) => p.id !== id);
    res.json({ message: "🗑️ Disco eliminado correctamente" });
  } catch (err) {
    const error = err as Error;
    res.status(500).json({ error: "Error al eliminar el disco", detail: error.message });
  }
});

// Ruta no encontrada
app.use((_req: Request, res: Response): void => {
  res.status(404).json({ error: "Ruta no encontrada" });
});

// Middleware de error
app.use(errorHandler);

app.listen(PORT, (): void => {
  console.log(`🚀 Server started at http://localhost:${PORT}`);
});


const BASE_URL = `http://localhost:${PORT}/ld`;

const getLd = async (id?: number): Promise<LD[] | LD | undefined> => {
  try {
    const url = id ? `${BASE_URL}/${id}` : BASE_URL;
    const res = await axios.get(url);
    return res.data;
  } catch (err) {
    const error = err as AxiosError;
    console.error("Axios error:", error.message);
  }
};

const postLd = async (
  filmName: string,
  rotationType: RotationType,
  region: string,
  lenghtMinutes: number,
  videoFormat: VideoFormat
): Promise<LD | undefined> => {
  try {
    const res = await axios.post<LD>(BASE_URL, {
      filmName,
      rotationType,
      region,
      lenghtMinutes,
      videoFormat,
    });
    return res.data;
  } catch (err) {
    const error = err as AxiosError;
    console.error("Axios error:", error.message);
  }
};

const putLd = async (
  id: number,
  updates: Partial<Omit<LD, "id">>
): Promise<LD | undefined> => {
  try {
    // Validación básica antes de enviar (opcional pero recomendado)
    if (typeof id !== "number" || id <= 0) {
      throw new Error("ID inválido. Debe ser un número positivo.");
    }

    const allowedKeys = ["filmName", "rotationType", "region", "lenghtMinutes", "videoFormat"];
    const invalidKeys = Object.keys(updates).filter((key) => !allowedKeys.includes(key));

    if (invalidKeys.length > 0) {
      throw new Error(`Campos no permitidos: ${invalidKeys.join(", ")}`);
    }

    const res = await axios.put<LD>(`${BASE_URL}/${id}`, updates);
    console.log("✅ Disco actualizado correctamente:", res.data);
    return res.data;
  } catch (err) {
    const error = err as AxiosError;
    if (axios.isAxiosError(error)) {
      console.error("Axios error:", error.response?.data || error.message);
    } else {
      console.error("Error general:", (err as Error).message);
    }
  }
};

const deleteLd = async (id: number): Promise<unknown> => {
  try {
    const res = await axios.delete(`${BASE_URL}/${id}`);
    return res.data;
  } catch (err) {
    const error = err as AxiosError;
    console.error("Axios error:", error.message);
  }
};

// Ejemplo de uso (con top-level await en ESM)
(async () => {
  console.log(await getLd());
  console.log(await postLd("name3", "CAV", "JAP", 200, "PAL"));
  console.log(await getLd());
  console.log(await putLd(1, {filmName: "Blade Runner",lenghtMinutes: 118,videoFormat: "PAL"}));
  console.log(await getLd());
  console.log(await deleteLd(2));
  console.log(await getLd());
})();