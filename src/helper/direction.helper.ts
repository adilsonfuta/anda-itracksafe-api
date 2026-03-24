export class DirectionHelper{

    private static readonly directions = [
        "North", "Northeast", "East","Southeast","South","Southwest","West", "NorthWest"];

    static getDirection(deg: number): string {
        if(deg === undefined || deg ===null) return 'unknown';
        const index = Math.round(deg/45) % 8;
        return this.directions[index];
    }

    static getDirectionWithDegree(deg: number): string {
        return `${this.getDirection(deg)} (${deg})`
    }

}