import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import Google from 'next-auth/providers/google';
import { db, ensureDbReady } from '@/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';

export const isGoogleAuthConfigured = Boolean(
  process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET
);

const providers = [
  ...(isGoogleAuthConfigured
    ? [
        Google({
          clientId: process.env.AUTH_GOOGLE_ID!,
          clientSecret: process.env.AUTH_GOOGLE_SECRET!,
        }),
      ]
    : []),
  Credentials({
    id: 'credentials',
    name: 'Acceso Institucional o Demo',
    credentials: {
      identifier: { label: 'Usuario o Correo', type: 'text' },
      password: { label: 'Contraseña', type: 'password' },
      demoUserId: { label: 'Demo User ID', type: 'text' },
    },
    async authorize(credentials) {
      await ensureDbReady();

      // 1. Acceso Demo rápido (1 clic para presentaciones/pruebas)
      const demoUserId =
        typeof credentials?.demoUserId === 'string'
          ? credentials.demoUserId.trim()
          : '';
      if (demoUserId) {
        const [user] = await db
          .select()
          .from(users)
          .where(eq(users.id, demoUserId))
          .limit(1);
        if (user) {
          return {
            id: user.id,
            name: user.name,
            email: user.email,
            image: user.avatarUrl,
            role: user.role,
          };
        }
        return null;
      }

      const identifier =
        typeof credentials?.identifier === 'string'
          ? credentials.identifier.trim()
          : '';
      const password =
        typeof credentials?.password === 'string'
          ? credentials.password.trim()
          : '';

      if (!identifier) return null;

      // 2. Credenciales institucionales SUPER_ADMIN
      const superUser = process.env.SUPER_ADMIN_USER || 'CIENCIA_TECNOLOGIA';
      const superPass = process.env.SUPER_ADMIN_PASS || 'CYT_01012023';

      if (
        (identifier === superUser ||
          identifier.toLowerCase() === 'admin@semaforoagricola.ve') &&
        password === superPass
      ) {
        const [admin] = await db
          .select()
          .from(users)
          .where(eq(users.role, 'SUPER_ADMIN'))
          .limit(1);
        if (admin) {
          return {
            id: admin.id,
            name: admin.name,
            email: admin.email,
            image: admin.avatarUrl,
            role: admin.role,
          };
        }
      }

      // 3. Acceso por correo o usuario registrado con contraseña
      const [existing] = await db
        .select()
        .from(users)
        .where(eq(users.email, identifier.toLowerCase()))
        .limit(1);

      if (existing && existing.role !== 'SUPER_ADMIN') {
        const validCustomPassword =
          existing.password && existing.password === password;
        const validDemoPassword =
          !existing.password &&
          (password === 'demo2026' || password === '123456');

        if (validCustomPassword || validDemoPassword) {
          return {
            id: existing.id,
            name: existing.name,
            email: existing.email,
            image: existing.avatarUrl,
            role: existing.role,
          };
        }
      }

      return null;
    },
  }),
];

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,
  session: { strategy: 'jwt' },
  pages: {
    signIn: '/login',
  },
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === 'google' && user.email) {
        await ensureDbReady();
        const email = user.email.toLowerCase();
        const [existing] = await db
          .select()
          .from(users)
          .where(eq(users.email, email))
          .limit(1);

        if (!existing) {
          const newId = `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          await db.insert(users).values({
            id: newId,
            name: user.name || 'Usuario AgroTech',
            email,
            avatarUrl: user.image || '/images/avatar-farmer-1.svg',
            role: 'AGRICULTOR',
            estado: 'Miranda',
            municipio: 'Sucre',
            latitud: 10.4806,
            longitud: -66.9036,
            planSuscripcion: 'GRATUITO',
            estadoSuscripcion: 'ACTIVA',
            montoMensualUsd: 0,
            promedioEstrellas: 5.0,
            totalResenas: 0,
          });
          user.id = newId;
        } else {
          user.id = existing.id;
        }
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role?: string }).role || 'AGRICULTOR';
      }
      if (token.email) {
        await ensureDbReady();
        const [dbUser] = await db
          .select({
            id: users.id,
            role: users.role,
            name: users.name,
            avatarUrl: users.avatarUrl,
          })
          .from(users)
          .where(eq(users.email, token.email.toLowerCase()))
          .limit(1);
        if (dbUser) {
          token.id = dbUser.id;
          token.role = dbUser.role;
          token.name = dbUser.name;
          token.picture = dbUser.avatarUrl;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = String(token.id || '');
        (session.user as { role?: string }).role = String(
          token.role || 'AGRICULTOR'
        );
      }
      return session;
    },
  },
});

export async function getCurrentUser() {
  const session = await auth();
  if (!session?.user?.id) return null;
  await ensureDbReady();
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, session.user.id))
    .limit(1);
  return user || null;
}
