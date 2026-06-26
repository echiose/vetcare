import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/axios";

const AuthContext = createContext(null);

const getDashboardPath = (role) => { // Helper function to determine dashboard path based on user role
  switch (role) {
    case "ADMIN":
      return "/admin";
    case "DOCTOR":
      return "/doctor";
    case "RECEPTION":
      return "/reception";
    case "CLIENT":
      return "/client";
    default:
      return "/login";
  }
};

export const AuthProvider = ({ children }) => {

  const [user, setUser] = useState(null);// Store user data in state
  const [loading, setLoading] = useState(true);// Track loading state while checking current user

  const token = localStorage.getItem("vetcare_token");// Get token from localStorage to determine if user is authenticated

  const isAuthenticated = Boolean(user && token);// user is authenticated if both user data and token are present  

  const checkCurrentUser = async () => {
    try {
      const savedToken = localStorage.getItem("vetcare_token"); // Check if token exists in localStorage

      if (!savedToken) {// If no token, user is not authenticated
        setUser(null);//no current user data, set user to null
        return;
      }

      const response = await api.get("/auth/me");// Make API call to get current user data using the token

      setUser(response.data.data);// If successful, set the user data in state
    } catch (error) {// If there's an error (token expired or invalid), remove token and set user to null
      localStorage.removeItem("vetcare_token");
      setUser(null);
    } finally {// After checking for current user, set loading to false
      setLoading(false);
    }
  };

  const login = async ({ email, password }) => {
    const response = await api.post("/auth/login", {// Make API call to login endpoint with email and password
      email,
      password,
    });

    const { token, user } = response.data.data;

    localStorage.setItem("vetcare_token", token);// Store the received token in localStorage for future authenticated requests
    setUser(user);// Set the user data in state

    return user;
  };

  const register = async ({ name, email, password, phone, address }) => {
    const response = await api.post("/auth/register", {// Make API call to register as client
      name,
      email,
      password,
      phone,
      address,
    });

    return response.data.data.user;
  };

  const logout = () => {
    localStorage.removeItem("vetcare_token");// Remove the token from localStorage to log out the user
    setUser(null);// Clear the user data from state
  };

  useEffect(() => {// Check if there's a current user based on the token in localStorage when the AuthProvider component mounts
    checkCurrentUser();
  }, []);

  return (// Provide the authentication context to child components with user data, loading state, authentication status, and auth functions
    <AuthContext.Provider 
      value={{
        user,
        loading,
        isAuthenticated,
        login,
        register,
        logout,
        getDashboardPath,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => { // Custom hook to access the authentication context in other components
  return useContext(AuthContext);
};
