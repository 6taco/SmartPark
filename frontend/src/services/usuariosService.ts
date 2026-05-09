import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8800";
const API_URL = `${BASE_URL}/api/usuarios`;

export interface Usuario {
  id_usuario: number;
  username: string;
  nombre_completo: string;
  email: string;
  estado: string;
  nombre_rol: string; // O id_rol dependiendo de cómo lo devuelva tu backend
  id_rol?: number;
}
export interface Usuario {
  id_usuario: number;
  username: string;
  nombre_completo: string;
  email: string;
  estado: string;
  nombre_rol: string; // Viene del JOIN en el backend
  id_rol?: number;    // Útil para ediciones
}
export const loginRequest = async (username: string, password: string) => {
  try {
    const res = await axios.post(`${API_URL}/login`, {
      username,
      password,
    });

    return res.data; // viene { message, user }
  } catch (err: any) {
    throw err.response?.data || { message: "服务器连接错误" };
  }
};

export interface CreateUserParams {
  username: string;
  password:  string;
  nombre_completo: string;
  email: string;
  id_rol: number;
}

// Listar usuarios
export const getUsuarios = async (): Promise<Usuario[]> => {
  try {
    const res = await axios.get(`${API_URL}/listar`);
    return res.data;
  } catch (error: any) {
    throw error.response?.data || { message: "获取用户列表失败" };
  }
};

// Crear usuario
export const createUsuario = async (user: CreateUserParams) => {
  try {
    const res = await axios.post(`${API_URL}/register`, user);
    return res.data;
  } catch (error: any) {
    throw error.response?.data || { message: "创建用户失败" };
  }
};

// Eliminar usuario
export const deleteUsuario = async (id: number) => {
  try {
    await axios.delete(`${API_URL}/eliminar/${id}`);
  } catch (error: any) {
    throw error.response?.data || { message: "删除用户失败" };
  }
};

// Editar usuario (Opcional, si quieres implementarlo después)
export const updateUsuario = async (id: number, data: Partial<Usuario> & { id_rol?: number }) => {
  try {
    // Enviamos los datos parciales al backend
    const res = await axios.put(`${API_URL}/editar/${id}`, data);
    return res.data;
  } catch (error: any) {
    throw error.response?.data || { message: "更新用户失败" };
  }
};