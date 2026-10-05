// C:\PoliceAI-Command-Center\client\src\context\AuthContext.jsx

import { createContext, useContext, useState, useEffect } from "react";
import API from "../services/api";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {

  const [user, setUser] = useState(null);

  const [token, setToken] = useState(
    localStorage.getItem("token")
  );

  const [loading, setLoading] = useState(true);



  useEffect(() => {

    const storedUser = localStorage.getItem("user");

    if (storedUser && token) {

      setUser(
        JSON.parse(storedUser)
      );

    }

    setLoading(false);

  }, [token]);





  const login = async (email, password) => {

    const response = await API.post("/auth/login", {
      email,
      password
    });

    const { token: jwtToken, user } = response.data;

    localStorage.setItem("token", jwtToken);
    localStorage.setItem("user", JSON.stringify(user));

    setToken(jwtToken);
    setUser(user);

    return user;

  };





  const register = async (name, email, password) => {
    const response = await API.post("/auth/register", {
      name,
      email,
      password,
    });

    const { token: jwtToken, user } = response.data;

    // Support both common backend responses:
    // 1) registration returns token + user -> log in immediately
    // 2) registration returns only success/user -> send user to login
    if (jwtToken && user) {
      localStorage.setItem("token", jwtToken);
      localStorage.setItem("user", JSON.stringify(user));

      setToken(jwtToken);
      setUser(user);

      return { token: jwtToken, user };
    }

    return response.data;
  };


  const logout = () => {

    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setToken(null);
    setUser(null);

  };




  return (

    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        isAuthenticated: !!token
      }}
    >

      {children}

    </AuthContext.Provider>

  );

};

export const useAuth = () => useContext(AuthContext);