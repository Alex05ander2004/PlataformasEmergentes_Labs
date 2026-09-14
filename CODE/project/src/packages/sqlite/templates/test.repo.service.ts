import BaseSQLiteRepoService from "../repo.service";
import { TestEntity } from "./test.entity";

export default class TestRepoService extends BaseSQLiteRepoService<TestEntity> {

    static #instance: TestRepoService;
    static get instance() {
        if (!this.#instance) {
            this.#instance = new TestRepoService();
        }
        return this.#instance;
    }

    constructor() {
        super(TestEntity);
    }
}

export const TEST_REPO_SERVICE = TestRepoService.instance;