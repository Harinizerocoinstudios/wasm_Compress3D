export interface Movie {
  id: number;
  title: string;
  rating: number;
  poster: string;
  cast: string[];
  musicDirector: string;
  genre: string;
  director: string;
  writer: string;
}

const saved = localStorage.getItem("userData");
if (saved) {
  const parsed = JSON.parse(saved);
  console.log(parsed.email, parsed.password, parsed.remember);
}