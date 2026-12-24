import HeroImg from "@/public/images/login.svg";
import Button from "../ui/button/Button";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema } from "@/lib/schema";
import { loginUser } from "@/services/admin.service";
import { useNavigate } from "react-router-dom";
import { AUTH_TOKEN_KEY, SYSTEM_ROUTES } from "@/utils/common.constants";
import { takeSignedOutNotice } from "@/utils/inactiveSession";
import { useAuth } from "@/context/AuthContext";
import Label from "../common/form/Label";
import Input from "../common/form/input/InputField";

type LoginFormData = z.infer<typeof loginSchema>;

const Login = () => {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema)
  });

  const { setIsAuthenticated, refreshAuth } = useAuth();

  const navigate = useNavigate();
  const [notice] = useState(takeSignedOutNotice);

  const onSubmit = async (data: LoginFormData) => {
    try {
      const response = await loginUser(data);

      if (response?.accessToken) {
        // localStorage, so a module opened in a new tab stays signed in.
        localStorage.setItem(AUTH_TOKEN_KEY, response.accessToken);
        sessionStorage.removeItem(AUTH_TOKEN_KEY);

        setIsAuthenticated(true);

        await refreshAuth();

        navigate(SYSTEM_ROUTES.DASHBOARD, { replace: true });
      }
    } catch (error) {
      console.error("Login error:", error);
    }
  };

  return (
    <div className="flex h-screen">
      <div className="hidden lg:flex items-center justify-center flex-1 bg-white text-black">
        <div className="max-w-md text-center">
          <img src={HeroImg} alt="herosection.png" />
        </div>
      </div>
      <div className="w-full bg-gray-100 lg:w-1/2 flex items-center justify-center">
        <div className="max-w-md w-full p-6">
          <h1 className="text-3xl font-semibold mb-6 text-black text-center">
            Sign In
          </h1>
          {notice && (
            <p
              role="alert"
              className="mb-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {notice}
            </p>
          )}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <Label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700"
              >
                Email
              </Label>
              <Input
                type="text"
                id="email"
                {...register("email")}
                className="mt-1 p-2 w-full border rounded-md focus:border-gray-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-300 transition-colors duration-300"
              />
              {errors.email && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.email.message}
                </p>
              )}
            </div>
            <div>
              <Label
                htmlFor="password"
                className="block text-sm font-medium text-gray-700"
              >
                Password
              </Label>
              <Input
                type="password"
                id="password"
                {...register("password")}
                className="w-full border rounded-md focus:border-gray-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-300 transition-colors duration-300"
              />
              {errors.password && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.password.message}
                </p>
              )}
            </div>
            <div>
              <Button type="submit" className="w-full" loading={isSubmitting}>
                Sign In
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;
