'use client';
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Eye, EyeOff, Lock, Mail, Shield } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useUser } from "@/contexts/UserContext";
import { userService } from "@/services/user.service";

export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [challengeId, setChallengeId] = useState<string | null>(null);
    const [otpCode, setOtpCode] = useState("");
    const [isResending, setIsResending] = useState(false);
    const router = useRouter();
    const { verifyLogin2fa, resendLogin2fa, checkAuth, isLoading, isAuthenticated } = useUser();

    useEffect(() => {
        if (isAuthenticated && !isLoading && !challengeId) {
            router.push('/dashboard');
        }
    }, [isAuthenticated, isLoading, challengeId, router]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        if (!email || !password) {
            setError("Veuillez remplir tous les champs");
            return;
        }

        if (!email.includes('@')) {
            setError("Veuillez entrer une adresse email valide");
            return;
        }

        setIsSubmitting(true);

        try {
            const response = await userService.login({ email, password });
            const data = response?.data;

            if (data?.challengeId && (data.requiresTwoFactor || !data.user)) {
                setChallengeId(String(data.challengeId));
                setOtpCode("");
                return;
            }

            if (response.success && data?.user) {
                await checkAuth();
                router.push('/dashboard');
                return;
            }

            setError(response.message || "Email ou mot de passe incorrect");
        } catch (err: any) {
            setError(err.message || "Une erreur est survenue lors de la connexion");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleVerifyOtp = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        if (!challengeId) {
            setError("Session de vérification expirée. Reconnectez-vous.");
            return;
        }

        if (!/^\d{6}$/.test(otpCode)) {
            setError("Veuillez entrer le code à 6 chiffres");
            return;
        }

        setIsSubmitting(true);
        try {
            const success = await verifyLogin2fa(challengeId, otpCode);
            if (success) {
                router.push('/dashboard');
            } else {
                setError("Code invalide ou expiré");
            }
        } catch (err: any) {
            setError(err.message || "Code invalide ou expiré");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleResendOtp = async () => {
        if (!challengeId) return;
        setIsResending(true);
        setError("");
        try {
            const newChallengeId = await resendLogin2fa(challengeId);
            if (newChallengeId) {
                setChallengeId(newChallengeId);
                setOtpCode("");
            } else {
                setError("Impossible de renvoyer le code");
            }
        } catch (err: any) {
            setError(err.message || "Impossible de renvoyer le code");
        } finally {
            setIsResending(false);
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-green-50 to-green-100 flex items-center justify-center">
                <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 border-4 border-gray-300 border-t-[#3A7B59] rounded-full animate-spin"></div>
                    <span className="text-gray-600">Chargement...</span>
                </div>
            </div>
        );
    }

    if (isAuthenticated && !challengeId) {
        return null;
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-green-50 to-green-100 flex items-center justify-center p-4">
            <div className="w-full max-w-md">
                <div className="text-center mb-6 lg:mb-8">
                    <div className="flex items-center justify-center mb-3 lg:mb-4">
                        <div
                            className="relative cursor-pointer hover:opacity-80 transition-opacity"
                            onClick={() => router.push('/')}
                        >
                            <Image
                                src="/assets/logo.png"
                                alt="Rose des Vins"
                                width={80}
                                height={80}
                                className="lg:w-20 lg:h-20 w-16 h-16 object-contain"
                                priority
                            />
                        </div>
                    </div>
                    <h1 className="text-xl lg:text-2xl font-bold text-gray-900 mb-1 lg:mb-2">
                        Rose des Vins
                    </h1>
                    <p className="text-xs lg:text-sm text-gray-600">
                        Connectez-vous à votre espace viticulteur
                    </p>
                </div>

                <Card className="shadow-xl border-0">
                    <CardHeader className="space-y-1 pb-4 lg:pb-6">
                        <CardTitle className="text-lg lg:text-xl font-bold text-center text-gray-900">
                            {challengeId ? 'Vérification' : 'Connexion'}
                        </CardTitle>
                        <p className="text-xs lg:text-sm text-gray-600 text-center">
                            {challengeId
                                ? 'Entrez le code reçu par email'
                                : 'Accédez à votre tableau de bord'}
                        </p>
                    </CardHeader>
                    <CardContent>
                        {challengeId ? (
                            <form onSubmit={handleVerifyOtp} className="space-y-4 lg:space-y-6">
                                {error && (
                                    <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md text-sm">
                                        {error}
                                    </div>
                                )}

                                <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                                    <div className="flex items-start space-x-2">
                                        <Shield className="h-4 w-4 text-[#3A7B59] mt-0.5" />
                                        <p className="text-xs text-gray-700">
                                            Un code à 6 chiffres a été envoyé à <strong>{email}</strong>.
                                            Il expire dans 10 minutes.
                                        </p>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="otp" className="text-xs lg:text-sm font-medium">
                                        Code de vérification
                                    </Label>
                                    <Input
                                        id="otp"
                                        type="text"
                                        inputMode="numeric"
                                        autoComplete="one-time-code"
                                        placeholder="000000"
                                        value={otpCode}
                                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                        className="h-10 lg:h-11 text-center text-lg tracking-[0.4em] font-mono border-gray-300 focus:ring-2 focus:ring-opacity-50"
                                        style={{ '--tw-ring-color': '#3A7B59' } as React.CSSProperties}
                                        required
                                    />
                                </div>

                                <Button
                                    type="submit"
                                    disabled={isSubmitting || otpCode.length !== 6}
                                    className="w-full h-10 lg:h-11 text-white font-medium text-xs lg:text-sm hover:opacity-90 transition-opacity"
                                    style={{ backgroundColor: '#3A7B59' }}
                                >
                                    {isSubmitting ? (
                                        <div className="flex items-center space-x-2">
                                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                            <span>Vérification...</span>
                                        </div>
                                    ) : (
                                        "Valider le code"
                                    )}
                                </Button>

                                <div className="flex items-center justify-between text-xs lg:text-sm">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setChallengeId(null);
                                            setOtpCode("");
                                            setError("");
                                        }}
                                        className="text-gray-600 hover:underline"
                                    >
                                        Retour
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleResendOtp}
                                        disabled={isResending}
                                        className="hover:underline disabled:opacity-50"
                                        style={{ color: '#3A7B59' }}
                                    >
                                        {isResending ? 'Envoi...' : 'Renvoyer le code'}
                                    </button>
                                </div>
                            </form>
                        ) : (
                            <form onSubmit={handleSubmit} className="space-y-4 lg:space-y-6">
                                {error && (
                                    <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md text-sm">
                                        {error}
                                    </div>
                                )}

                                <div className="space-y-2">
                                    <Label htmlFor="email" className="text-xs lg:text-sm font-medium">
                                        Adresse email
                                    </Label>
                                    <div className="relative">
                                        <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                        <Input
                                            id="email"
                                            type="email"
                                            placeholder="votre.email@exemple.com"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            className="pl-10 h-10 lg:h-11 text-xs lg:text-sm border-gray-300 focus:ring-2 focus:ring-opacity-50"
                                            style={{
                                                '--tw-ring-color': '#3A7B59'
                                            } as React.CSSProperties}
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="password" className="text-xs lg:text-sm font-medium">
                                        Mot de passe
                                    </Label>
                                    <div className="relative">
                                        <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                        <Input
                                            id="password"
                                            type={showPassword ? "text" : "password"}
                                            placeholder="Votre mot de passe"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            className="pl-10 pr-10 h-10 lg:h-11 text-xs lg:text-sm border-gray-300 focus:ring-2 focus:ring-opacity-50"
                                            style={{
                                                '--tw-ring-color': '#3A7B59'
                                            } as React.CSSProperties}
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                        >
                                            {showPassword ? (
                                                <EyeOff className="h-4 w-4" />
                                            ) : (
                                                <Eye className="h-4 w-4" />
                                            )}
                                        </button>
                                    </div>
                                </div>

                                <div className="flex justify-end">
                                    <Link
                                        href="/forgot-password"
                                        className="text-xs lg:text-sm hover:underline"
                                        style={{ color: '#3A7B59' }}
                                    >
                                        Mot de passe oublié ?
                                    </Link>
                                </div>

                                <Button
                                    type="submit"
                                    disabled={isSubmitting || isLoading}
                                    className="w-full h-10 lg:h-11 text-white font-medium text-xs lg:text-sm hover:opacity-90 transition-opacity"
                                    style={{ backgroundColor: '#3A7B59' }}
                                >
                                    {(isSubmitting || isLoading) ? (
                                        <div className="flex items-center space-x-2">
                                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                            <span>Connexion...</span>
                                        </div>
                                    ) : (
                                        "Se connecter"
                                    )}
                                </Button>
                            </form>
                        )}

                        <Separator className="my-4 lg:my-6" />

                        <div className="text-center">
                            <p className="text-xs text-gray-500">
                                En vous connectant, vous acceptez nos{" "}
                                <Link
                                    href="/terms"
                                    className="hover:underline"
                                    style={{ color: '#3A7B59' }}
                                >
                                    conditions d'utilisation
                                </Link>
                                {" "}et notre{" "}
                                <Link
                                    href="/privacy"
                                    className="hover:underline"
                                    style={{ color: '#3A7B59' }}
                                >
                                    politique de confidentialité
                                </Link>
                                .
                            </p>
                        </div>
                    </CardContent>
                </Card>

                <div className="text-center mt-4 lg:mt-6">
                    <p className="text-xs lg:text-sm text-gray-600">
                        Besoin d'aide ?{" "}
                        <Link
                            href="/contact"
                            className="font-medium hover:underline"
                            style={{ color: '#3A7B59' }}
                        >
                            Contactez le support
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
