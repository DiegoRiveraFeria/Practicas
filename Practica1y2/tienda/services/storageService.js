export const StorageService = {//generamos el objeto StorageService
  save(key, data) {//le pasamos el nombre  y la lista de datos
    try {//avisos ala consola 
      localStorage.setItem(key, JSON.stringify(data));//convertimos el arreglo en texto 
    } catch (error) {
      console.error("Error al guardar en localStorage:", error);
    }
  },

  get(key) {//obtener los datos con el nombre key 
    try {
      const data = localStorage.getItem(key);//obtine los datos si hay
      return data ? JSON.parse(data) : null;//si hay devuelve en un arreglo y si no null
    } catch (error) {//avisos
      console.error("Error al leer de localStorage:", error);
      return null;
    }
  }
};
