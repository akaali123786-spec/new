'use client'
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ThemeToggle } from "@/components/theme-toggle";
import { signIn } from "@/features/auth/actions/sign-in";
import { signInSchema } from "@/features/auth/schema";
import { LOGO } from "@/lib/school_constants";

// Google Icon Component
function GoogleIcon({ className }: { className?: string }) {
	return (
		<svg
			className={className}
			viewBox="0 0 24 24"
			xmlns="http://www.w3.org/2000/svg"
		>
			<path
				d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
				fill="#4285F4"
			/>
			<path
				d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
				fill="#34A853"
			/>
			<path
				d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
				fill="#FBBC05"
			/>
			<path
				d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
				fill="#EA4335"
			/>
		</svg>
	);
}

export default function LoginPage() {
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [isPending, setIsPending] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

	const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		setError(null);
		setFieldErrors({});

		// Client-side validation with Zod
		const parsed = signInSchema.safeParse({ email, password });
		if (!parsed.success) {
			const nextFieldErrors: { email?: string; password?: string } = {};
			for (const issue of parsed.error.issues) {
				const path = issue.path?.[0];
				if (path === "email" || path === "password") {
					nextFieldErrors[path] = issue.message;
				}
			}
			setFieldErrors(nextFieldErrors);
			setError(parsed.error.issues[0]?.message ?? "Invalid input");
			return;
		}
		setIsPending(true);
		const result = await signIn({ email, password });
		if (!result.ok) {
			setError(result.message);
			setIsPending(false);
		}
		// If successful, redirect happens server-side
	};

	const handleGoogleLogin = () => {
		// TODO: Implement Google OAuth
		console.log("Google login clicked");
	};

	return (
		<div className="min-h-screen flex flex-col lg:flex-row relative">
			{/* Theme Toggle - Top Right */}
			<div className="absolute top-4 right-4 z-50">
				<ThemeToggle />
			</div>

			{/* Left Side - Image Section */}
			<div className="relative hidden lg:flex lg:w-1/2 h-screen flex-col bg-muted p-10 text-white dark:border-r">
				{LOGO.loginImage ? (
					<>
						<div className="absolute inset-0">
							<img
								src={LOGO.loginImage}
								alt={LOGO.alt || "School background"}
								className="w-full h-full object-cover"
							/>
							<div className="absolute inset-0 bg-black/50 dark:bg-black/60" />
						</div>
					</>
				) : (
					<div className="absolute inset-0 bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-800 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900" />
				)}
				
				<div className="relative z-20 flex items-center text-lg font-medium gap-3">
					{LOGO.src ? (
						<img src={LOGO.src} alt={LOGO.alt} className="h-24 w-24" />
					) : (
						<div className="text-3xl font-bold">{LOGO.name}</div>
					)}
					<span className="text-2xl font-bold">{LOGO.name}</span>
				</div>
			</div>

			{/* Right Side - Login Form */}
			<div className="flex-1 flex items-center justify-center p-4 md:p-8 lg:p-8 bg-background">
				<div className="w-full max-w-md space-y-8">
					{/* Logo - Mobile Only */}
					<div className="flex flex-col items-center space-y-2 text-center lg:hidden mb-4">
						<div className="flex items-center gap-3">
							{LOGO.src ? (
								<img src={LOGO.src} alt={LOGO.alt} className="h-8 w-8" />
							) : (
								<div className="text-5xl font-bold text-foreground tracking-tight">Ws</div>
							)}
							{LOGO.name && (
								<h2 className="text-xl tracking-tight font-semibold text-foreground">
									{LOGO.name}
								</h2>
							)}
						</div>
					</div>

					{/* Header */}
					<div className="text-center space-y-2">
						<h1 className="text-3xl font-semibold tracking-tight text-foreground">
							Log in to your account
						</h1>
						<p className="text-sm text-muted-foreground">
							Enter your email and password below to log in.
						</p>
					</div>

					{/* Social Login Buttons */}
					<div>
						<Button
							type="button"
							variant="outline"
							className="w-full border-border bg-background hover:bg-accent hover:text-accent-foreground dark:bg-background dark:border-border dark:hover:bg-accent/50"
							onClick={handleGoogleLogin}
							disabled={isPending}
						>
							<GoogleIcon className="h-5 w-5 mr-2" />
							Continue with Google
						</Button>
					</div>

					{/* Login Form */}
					<form onSubmit={handleSubmit} className="space-y-4">
						{/* Email Field */}
						<div className="space-y-2">
							<Label htmlFor="email" className="text-foreground">
								Email address
							</Label>
							<Input
								id="email"
								type="email"
								placeholder="email@example.com"
								value={email}
								onChange={(e) => setEmail(e.target.value)}
								disabled={isPending}
								className="bg-background border-border text-foreground placeholder:text-muted-foreground"
							/>
							{fieldErrors.email && (
								<p className="text-sm text-destructive">{fieldErrors.email}</p>
							)}
						</div>

						{/* Password Field */}
						<div className="space-y-2">
							<div className="flex items-center justify-between">
								<Label htmlFor="password" className="text-foreground">
									Password
								</Label>
								<a
									href="#"
									className="text-sm text-muted-foreground hover:text-foreground underline underline-offset-4"
									onClick={(e) => {
										e.preventDefault();
										// TODO: Implement forgot password
									}}
								>
									Forgot password?
								</a>
							</div>
							<Input
								id="password"
								type="password"
								placeholder="Password"
								value={password}
								onChange={(e) => setPassword(e.target.value)}
								disabled={isPending}
								className="bg-background border-border text-foreground placeholder:text-muted-foreground"
							/>
							{fieldErrors.password && (
								<p className="text-sm text-destructive">{fieldErrors.password}</p>
							)}
						</div>

						{/* Error Message */}
						{error && !fieldErrors.email && !fieldErrors.password && (
							<p className="text-sm text-destructive text-center">{error}</p>
						)}

						{/* Submit Button */}
						<Button
							type="submit"
							className="w-full bg-black text-white hover:bg-gray-800 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-100 font-medium cursor-pointer"
							disabled={isPending}
						>
							{isPending ? "Logging in..." : "Log in"}
						</Button>
					</form>
				</div>
			</div>
		</div>
	);
}
