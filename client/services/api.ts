import type { MovietelleApi } from "@/services/contracts";
import { httpMovietelleApi } from "@/services/http/movietelle-api";
import { mockApi } from "@/services/mock/api";

const useMockData = process.env.NEXT_PUBLIC_API_URL === "mock";

export const movietelleApi: MovietelleApi = useMockData
  ? mockApi
  : httpMovietelleApi;
