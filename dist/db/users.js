// Generated from src/db/users.ts by npm run build:vercel — edit the file in src/, not this one.
// Team accounts for the admin area.
//
// The first owner account comes from the .env file (ADMIN_USERNAME +
// ADMIN_PASSWORD_HASH) — that way there is never a default password. The owner
// can then add team members here. Owners can do everything; staff can manage
// bookings, the calendar and photos, but cannot manage team accounts.

                                      
import { hashPassword, verifyPassword } from '../auth/password.js';
import { settings } from '../lib/env.js';

                                     

                            
                                              
             
                   
                      
             
                  
                         
                   
 

export class UserError extends Error {}

const USERNAME_RE = /^[a-z0-9._-]{3,32}$/i;

                                                                                                                                                

function toUser(r     )            {
  return { id: r.id, username: r.username, displayName: r.display_name, role: r.role, active: !!r.active, sessionVersion: r.session_version, fromEnv: false };
}

export function envOwner()                   {
  if (!settings.admin.username || !settings.admin.passwordHash) return null;
  return { id: 0, username: settings.admin.username, displayName: settings.admin.username, role: 'owner', active: true, sessionVersion: 1, fromEnv: true };
}

export class UserStore {
           db    ;
  constructor(db    ) {
    this.db = db;
  }

  /** Is there an active owner account in the database? */
  async hasOwner()                   {
    return !!(await this.db.get("SELECT 1 AS yes FROM users WHERE role = 'owner' AND active = 1 LIMIT 1"));
  }

  async list()                       {
    return (await this.db.all     ('SELECT * FROM users ORDER BY active DESC, role, display_name')).map(toUser);
  }

  async get(id        )                            {
    const r = await this.db.get     ('SELECT * FROM users WHERE id = ?', [id]);
    return r ? toUser(r) : null;
  }

  /** Checks a username + password. Always runs the slow password check, so timing reveals nothing. */
  async authenticate(username        , password        )                            {
    const owner = envOwner();
    const r = await this.db.get     ('SELECT * FROM users WHERE username = ?', [username.trim()]);
    if (r) {
      const ok = verifyPassword(password, r.password_hash);
      return ok && r.active ? toUser(r) : null;
    }
    if (owner && owner.username.toLowerCase() === username.trim().toLowerCase()) {
      return verifyPassword(password, settings.admin.passwordHash) ? owner : null;
    }
    verifyPassword(password, 'scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA');
    return null;
  }

          check(input                                                                         ) {
    const username = input.username.trim();
    const displayName = input.displayName.trim().slice(0, 60);
    if (!USERNAME_RE.test(username)) throw new UserError('Username: 3–32 letters, numbers, dots, dashes or underscores.');
    if (envOwner()?.username.toLowerCase() === username.toLowerCase()) throw new UserError('That username is already used by the owner account.');
    if (!displayName) throw new UserError('Please enter the person\'s name.');
    if (input.role !== 'owner' && input.role !== 'staff') throw new UserError('Unknown role.');
    if (input.password.length < 12) throw new UserError('The password must be at least 12 characters.');
    return { username, displayName };
  }

  async create(input                                                                         )                     {
    const { username, displayName } = this.check(input);
    try {
      const res = await this.db.run('INSERT INTO users (username, display_name, role, password_hash) VALUES (?, ?, ?, ?)',
        [username, displayName, input.role, hashPassword(input.password)]);
      return (await this.get(Number(res.lastId))) ;
    } catch (err) {
      if (err instanceof Error && err.message.includes('UNIQUE')) throw new UserError('That username is already taken.');
      throw err;
    }
  }

  /**
   * Creates the very first owner — in ONE statement that only inserts while no owner
   * exists, so two people using the setup page at the same moment cannot both succeed.
   */
  async createFirstOwner(input                                                             )                     {
    const { username, displayName } = this.check({ ...input, role: 'owner' });
    if (envOwner()) throw new UserError('An owner account already exists. Please sign in.');
    let res;
    try {
      res = await this.db.run(`INSERT INTO users (username, display_name, role, password_hash)
        SELECT ?, ?, 'owner', ? WHERE NOT EXISTS (SELECT 1 FROM users WHERE role = 'owner' AND active = 1)`,
        [username, displayName, hashPassword(input.password)]);
    } catch (err) {
      if (err instanceof Error && err.message.includes('UNIQUE')) throw new UserError('That username is already taken.');
      throw err;
    }
    if (!res.changes) throw new UserError('An owner account already exists. Please sign in.');
    return (await this.get(Number(res.lastId))) ;
  }

  /** New password; also signs the person out everywhere. */
  async setPassword(id        , password        )                {
    if (password.length < 12) throw new UserError('The password must be at least 12 characters.');
    const res = await this.db.run('UPDATE users SET password_hash = ?, session_version = session_version + 1 WHERE id = ?', [hashPassword(password), id]);
    if (!res.changes) throw new UserError('Account not found.');
  }

  async setActive(id        , active         )                {
    const res = await this.db.run('UPDATE users SET active = ?, session_version = session_version + 1 WHERE id = ?', [active ? 1 : 0, id]);
    if (!res.changes) throw new UserError('Account not found.');
  }

  async setRole(id        , role      )                {
    if (role !== 'owner' && role !== 'staff') throw new UserError('Unknown role.');
    await this.db.run('UPDATE users SET role = ? WHERE id = ?', [role, id]);
  }

  async checkPassword(id        , password        )                   {
    const r = await this.db.get                           ('SELECT password_hash FROM users WHERE id = ?', [id]);
    return !!r && verifyPassword(password, r.password_hash);
  }
}
