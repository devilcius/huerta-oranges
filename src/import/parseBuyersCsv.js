function toIntegerOrZero(value) {
  if (value == null) return 0;
  const trimmed = String(value).trim();
  if (!trimmed) return 0;
  const numberValue = Number(trimmed.replace(",", "."));
  if (!Number.isFinite(numberValue)) return 0;
  return Math.max(0, Math.trunc(numberValue));
}

function readCsvRecords(text) {
  const records = [];
  let record = [];
  let field = "";
  let inQuotes = false;

  for (let index = 0; index < text.length; index++) {
    const character = text[index];

    if (inQuotes) {
      if (character !== '"') {
        field += character;
      } else if (text[index + 1] === '"') {
        field += '"';
        index++;
      } else {
        inQuotes = false;
      }
    } else if (character === '"' && field === "") {
      inQuotes = true;
    } else if (character === ";") {
      record.push(field);
      field = "";
    } else if (character === "\n" || character === "\r") {
      record.push(field);
      records.push(record);
      record = [];
      field = "";
      if (character === "\r" && text[index + 1] === "\n") index++;
    } else {
      field += character;
    }
  }

  if (inQuotes) throw new Error("El CSV contiene un campo con comillas sin cerrar.");
  record.push(field);
  records.push(record);

  return records.filter((cells) => cells.length > 1 || cells[0].trim() !== "");
}

function isYes(value) {
  const normalized = value?.trim().toUpperCase();
  return normalized === "SI" || normalized === "S\u00cd";
}

function parsePaidMethod(value) {
  const normalized = value?.trim().toUpperCase();
  if (normalized === "BIZUM") return "bizum";
  if (normalized === "EFECTIVO") return "cash";
  return null;
}

export function parseBuyersCsv(csvText) {
  const [headerRecord, ...records] = readCsvRecords(String(csvText ?? "").replace(/^\uFEFF/, ""));
  if (!headerRecord) return [];

  const header = headerRecord.map((cell) => cell.trim().toLowerCase());

  const nameIndex = header.findIndex((h) => h.startsWith("nombre"));
  const bags10Index = header.findIndex((h) => h === "bolsas_10" || h.includes("bolsas de 10"));
  const bags20Index = header.findIndex((h) => h === "bolsas_20" || h.includes("bolsas de 20"));
  const pickedIndex = header.indexOf("recogido");
  const paidIndex = header.indexOf("pagado");
  const methodIndex = header.indexOf("metodo_pago");
  const portionsIndex = header.indexOf("partes");

  if (nameIndex < 0 || bags10Index < 0 || bags20Index < 0) {
    throw new Error("Cabeceras CSV no reconocidas. Usa un CSV exportado o las columnas nombre, bolsas de 10 y bolsas de 20.");
  }

  const hasExportHeaders = header[bags10Index] === "bolsas_10" && header[bags20Index] === "bolsas_20";
  const rows = [];
  for (const columns of records) {
    const buyerName = String(columns[nameIndex] ?? "").trim();
    if (!buyerName && !(hasExportHeaders && columns.some((cell) => cell.trim() !== ""))) continue;
    const orangesPaid = isYes(columns[paidIndex]);

    const row = {
      buyerName,
      bagsOfTen: toIntegerOrZero(columns[bags10Index]),
      bagsOfTwenty: toIntegerOrZero(columns[bags20Index]),
      orangesPicked: isYes(columns[pickedIndex]),
      orangesPaid,
      paidMethod: orangesPaid ? parsePaidMethod(columns[methodIndex]) : null,
    };
    if (columns[portionsIndex]?.trim()) {
      try {
        row.portions = JSON.parse(columns[portionsIndex]);
        if (!Array.isArray(row.portions) || row.portions.length < 2) throw new Error();
      } catch {
        throw new Error(`Las partes del pedido de "${buyerName}" no tienen un formato válido.`);
      }
    }
    rows.push(row);
  }

  return rows;
}
