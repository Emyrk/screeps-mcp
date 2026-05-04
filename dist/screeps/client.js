import { ScreepsAPI } from 'screeps-api';
import { normalizeScreepsError } from './errors.js';
export class ScreepsClient {
    profile;
    dependencies;
    apiPromise;
    consoleSubscriptionPromise;
    constructor(profileName, profile, dependencies = {}) {
        void profileName;
        this.profile = profile;
        this.dependencies = dependencies;
    }
    async whoAmI() {
        const account = await this.getAccountInfo();
        return { userId: account.userId, username: account.username, gcl: account.gcl };
    }
    async getAccountInfo() {
        const account = await this.withApi((api) => api.raw.auth.me());
        return {
            userId: account._id,
            username: account.username,
            gcl: account.gcl,
            cpu: account.cpu,
            gpl: account.powerLevel ?? account.power ?? null
        };
    }
    async listBranches() {
        const response = await this.withApi((api) => api.raw.user.branches());
        return response.list;
    }
    async getActiveBranch(activeName = 'activeWorld') {
        const branches = await this.listBranches();
        const activeBranch = branches.find((branch) => activeName === 'activeWorld' ? branch.activeWorld : branch.activeSim);
        return activeBranch?.branch ?? null;
    }
    async getCode(branch) {
        const response = await this.withApi((api) => api.raw.user.code.get(branch));
        return { branch: response.branch, modules: response.modules };
    }
    async pushCode(branch, modules) {
        await this.withApi((api) => api.raw.user.code.set(branch, modules));
    }
    async setActiveBranch(branch, activeName) {
        await this.withApi((api) => api.raw.user.setActiveBranch(branch, activeName));
    }
    async cloneBranch(branch, newName, defaultModules) {
        await this.withApi((api) => api.raw.user.cloneBranch(branch, newName, defaultModules));
    }
    async executeConsole(expression, shard) {
        await this.withApi((api) => api.raw.user.console(expression, shard));
    }
    async getMemory(path, shard) {
        return this.withApi((api) => api.raw.user.memory.get(path, shard));
    }
    async setMemory(path, value, shard) {
        await this.withApi((api) => api.raw.user.memory.set(path, value, shard));
    }
    async getRoomObjects(room, shard) {
        return this.withApi((api) => api.raw.game.roomObjects(room, shard));
    }
    async getRoomTerrain(room, encoded, shard) {
        return this.withApi((api) => api.raw.game.roomTerrain(room, encoded, shard));
    }
    async getRoomStatus(room, shard) {
        return this.withApi((api) => api.raw.game.roomStatus(room, shard));
    }
    async getMapStats(rooms, statName, shard) {
        return this.withApi((api) => api.raw.game.mapStats(rooms, statName, shard));
    }
    async getRoomOverview(room, interval, shard) {
        return this.withApi((api) => api.raw.game.roomOverview(room, interval, shard));
    }
    async getShardInfo() {
        const response = await this.withApi((api) => api.raw.game.shards.info());
        return response.shards.map((shard) => ({
            name: shard.name,
            lastTicks: shard.lastTicks,
            cpuLimit: shard.cpuLimit,
            rooms: shard.rooms,
            users: shard.users,
            tick: shard.tick
        }));
    }
    async ensureConsoleSubscription() {
        this.consoleSubscriptionPromise ??= this.startConsoleSubscription();
        await this.consoleSubscriptionPromise;
    }
    async startConsoleSubscription() {
        const api = await this.getApi();
        await api.socket.connect();
        await api.socket.subscribe('console', this.getConsoleListener());
    }
    getConsoleListener() {
        return this.dependencies.consoleListener ?? (() => undefined);
    }
    async withApi(operation) {
        try {
            return await operation(await this.getApi());
        }
        catch (error) {
            throw normalizeScreepsError(error);
        }
    }
    async getApi() {
        this.apiPromise ??= this.createApi();
        return this.apiPromise;
    }
    async createApi() {
        const api = this.createBaseApi();
        if (usesPasswordAuth(this.profile)) {
            await api.auth(this.profile.username, this.profile.password);
        }
        return api;
    }
    createBaseApi() {
        const api = new ScreepsAPI(createApiOptions(this.profile));
        const socket = this.dependencies.socketFactory?.(api.socket);
        if (socket !== undefined) {
            Object.assign(api, { socket });
        }
        return api;
    }
}
function createApiOptions(profile) {
    const options = {
        hostname: profile.host,
        path: '/',
        protocol: profile.secure ? 'https' : 'http'
    };
    if (profile.port !== undefined) {
        options['port'] = profile.port;
    }
    if (hasToken(profile)) {
        const token = profile.token;
        options['token'] = token;
    }
    return options;
}
function usesPasswordAuth(profile) {
    return 'username' in profile;
}
function hasToken(profile) {
    return 'token' in profile && profile.token !== undefined;
}
