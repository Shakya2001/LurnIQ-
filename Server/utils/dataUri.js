import DataUriParser from "datauri/parser.js";
import path, { extname } from "path";

const parser = new DataUriParser();

const getDataUri = (file) => {
  try {
    if (!file || !file.originalname || !file.buffer) {
      throw new Error("Invalid file object");
    }
    const extName = path.extname(file.originalname).toString();
    return parser.format(extName, file.buffer).content;
  } catch (error) {
    console.log("Error processing file:", error);
    throw error;
  }
};

export default getDataUri;
