import axios from "axios";

const backend = process.env.NEXT_PUBLIC_API_URL;

const publicApi = axios.create({ baseURL: backend });

export { publicApi };