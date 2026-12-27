import * as React from 'react'
import { MultiSelectLister, ColumnInfo, CellInfo } from '../utils/multiselectlister';
import { ContextMenuDef, ContextMenuEntry } from '../utils/contextmenu';
import { TemplateEditor } from '../planing/templateeditor';
import { SplitAssign } from './splitassign';
import { AccountRecord, EnumDTO, Plan } from '../utils/dtos';
import { SendMessage, MessageID } from '../utils/messageid';

import { ListFilter } from 'lucide-react'
import * as css from '../css/index.css'
import { myParseJson, label } from '../utils/misc';
import { AssignEdit } from './assignedit';


enum AssignAction {
	NONE,
	CATEGORY,
	PLAN,
	SPLIT,
	TEMPLATE
}

interface AssignProps {
	sendmessage: SendMessage;
}

interface IState {
	plan: number | undefined;
	seletedAccountRecords: AccountRecord[];
	favcategory: EnumDTO[];
	action: AssignAction;
	filterenabled: boolean;
}

const assignmenu: string = "assignmenu";

export class Assign extends React.Component<AssignProps, IState> {

	columns: ColumnInfo<AccountRecord>[] = [
		{
			header: label("date"),
			getdata: (data: AccountRecord): string => { return data.executed.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) }
		}, {
			header: label("assign.otherparty"),
			cellrender: (cellinfo: CellInfo<AccountRecord>) => (
				<div>
					{(cellinfo.data.value > 0) ? cellinfo.data.sender : cellinfo.data.receiver}
				</div>
			)
		}, {
			header: label("details"),
			getdata: (data: AccountRecord) => { return data.details },
		}, {
			header: label("value"),
			cellrender: (cellinfo: CellInfo<AccountRecord>) => (

				<div style={{
					color: cellinfo.data.value >= 0 ? 'green' : 'red',
					textAlign: 'right'
				}}>
					{(cellinfo.data.value / 100).toFixed(2)}
				</div>

			)
		}];
	recordLister: MultiSelectLister<AccountRecord> | null = null;

	constructor(props: AssignProps) {
		super(props)
		this.state = {
			plan: undefined,
			seletedAccountRecords: [],
			favcategory: [],
			action: AssignAction.NONE,
			filterenabled: false
		}

		this.reload = this.reload.bind(this);
		this.loadFav = this.loadFav.bind(this);

		this.assignAuto = this.assignAuto.bind(this);
		this.assignSplit = this.assignSplit.bind(this);
		this.createTemplate = this.createTemplate.bind(this);

		this.assignCategory = this.assignCategory.bind(this);
		this.assignDirect = this.assignDirect.bind(this);
		this.executeAssignCategory = this.executeAssignCategory.bind(this);
		this.onAssign = this.onAssign.bind(this);
		this.assignPlan = this.assignPlan.bind(this);
	}

	filter(data: AccountRecord, filtertext: string): boolean {
		if (filtertext == undefined || filtertext.length == 0)
			return true;

		var filter :string[] = filtertext.toLowerCase().split(" ");
		var text :string = (data.details + " " + data.sender + " " + data.receiver + " " + data.value.toString() + " " + data.executed.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })).toLowerCase();
		for (var i = 0; i < filter.length; i++) {
			if (text.indexOf(filter[i]) < 0)
				return false;
		}	
		return true;
	}

	componentDidMount(): void {
		this.loadFav();
	}

	loadFav(): void {
		var self = this;
		fetch('category/subenumfavorite')
			.then((response: Response) => response.text())
			.then((text: string) => { self.setState({ favcategory: myParseJson(text) }) })
	}

	reload(): void {
		this.loadFav();
		if (this.recordLister)
			this.recordLister.reload();
	}

	clearAction(): void {
		this.setState({ action: AssignAction.NONE, seletedAccountRecords: [] });
		this.reload();
	};

	assignAuto(): void {
		fetch('assign/all')
			.then(this.reload);
	}

	assignSplit(): void {
		if (this.state.seletedAccountRecords.length == 1)
			this.setState({ action: AssignAction.SPLIT });
		else {
			this.props.sendmessage(label("assign.onevalue"), MessageID.INVALID_DATA);
		}
	}

	createTemplate(): void {
		if (this.state.seletedAccountRecords.length == 1)
			this.setState({ action: AssignAction.TEMPLATE });
		else {
			this.props.sendmessage(label("assign.onevalue"), MessageID.INVALID_DATA);
		}
	}

	assignCategory(): void {
		if (this.state.seletedAccountRecords.length > 0)
			this.setState({ action: AssignAction.CATEGORY });
		else
			this.props.sendmessage(label("assign.atleastonevalue"), MessageID.INVALID_DATA);
	}


	assignPlan(): void {
		if (this.state.seletedAccountRecords.length == 1)
			this.setState({ action: AssignAction.PLAN });
		else {
			this.props.sendmessage(label("assign.onevalue"), MessageID.INVALID_DATA);
		}
	}

	assignDirect(_: number, entry: ContextMenuEntry<AccountRecord>): void {
		let fav: EnumDTO = entry.data;
		this.executeAssignCategory(fav.value, "");
	}

	executeAssignCategory(sub: number, comment: string): void {
		var self = this;
		if (sub != undefined) {
			var request = { text: comment, subcategory: sub, ids: this.state.seletedAccountRecords.map(d => d.id) };
			var self = this;
			var jsonbody = JSON.stringify(request);
			fetch('assign/tosubcategory', {
				method: 'post',
				body: jsonbody,
				headers: {
					"Content-Type": "application/json"
				}
			}).then(() => self.clearAction());
		}
		else {
			self.setState({ action: AssignAction.NONE });
		}
	}

	onAssign(changed: boolean): void {
		if (changed) {
			this.clearAction();
		}
		else
			this.setState({ action: AssignAction.NONE });
	}

	renderAssignEditor(): React.JSX.Element {
		var recordId: number | undefined = this.state.seletedAccountRecords.length == 1 ? this.state.seletedAccountRecords[0].id : undefined;

		if (this.state.action == AssignAction.CATEGORY) {
			return <AssignEdit sendMessage={this.props.sendmessage} recordId={recordId} onAssign={this.onAssign} onAssignNewCats={this.executeAssignCategory} />;
		}
		else if (this.state.action == AssignAction.PLAN) {
			return <AssignEdit sendMessage={this.props.sendmessage} recordId={recordId} onAssign={this.onAssign} />;
		}
		else {
			return <></>;
		}
	}

	renderActionButton(func: () => void, disabled: boolean, labelid: string): React.JSX.Element {
		return (
			<button className={css.actionbutton}
				onClick={func}
				disabled={disabled}
				testdata-id={labelid}
			>
				{label(labelid)}
			</button>
		)
	}

	render(): React.JSX.Element {

		if (this.state.action == AssignAction.TEMPLATE) {
			return <TemplateEditor accountRecordId={this.state.seletedAccountRecords[0].id} onDetach={() => this.setState({ action: AssignAction.NONE })} />
		}


		if (this.state.action == AssignAction.SPLIT && this.state.seletedAccountRecords[0].id != undefined) {

			return <SplitAssign accountRecord={this.state.seletedAccountRecords[0]}
				accountRecordId={this.state.seletedAccountRecords[0].id}
				onCommit={() => this.clearAction()}
				sendMessage={this.props.sendmessage} />
		}

		let mainentries: ContextMenuEntry<AccountRecord>[] = [
			{ name: label("category"), func: this.assignCategory, active: this.state.seletedAccountRecords.length > 0 },
			{ name: label("plan"), func: this.assignPlan, active: this.state.seletedAccountRecords.length === 1 },
			{ name: label("assign.split"), func: this.assignSplit, active: this.state.seletedAccountRecords.length === 1 },
			{ name: "------------", func: () => { }, active: true }
		];
		let faventries: ContextMenuEntry<AccountRecord>[] = this.state.favcategory.map((e) => { return { name: e.text, func: this.assignDirect, data: e, active: true }; });

		var contextMenu: ContextMenuDef<AccountRecord> = {
			entries: mainentries.concat(faventries),
			title: label("assign.assign")
		}

		return (
			<div>
				<div className={css.actionbar}>
					{this.renderActionButton(this.assignAuto, false, "assign.auto")}
					{this.renderActionButton(this.assignCategory, this.state.seletedAccountRecords.length === 0, "assign.cat")}
					{this.renderActionButton(this.assignSplit, this.state.seletedAccountRecords.length !== 1, "assign.split")}
					{this.renderActionButton(this.assignPlan, this.state.seletedAccountRecords.length !== 1, "assign.plan")}
					{this.renderActionButton(this.createTemplate, this.state.seletedAccountRecords.length !== 1, "assign.template")}
					<button className={css.filterbutton}
						onClick={() => this.setState({ filterenabled: !this.state.filterenabled })}	>
					<ListFilter size={15} />
			</button>

				</div>
				<MultiSelectLister<AccountRecord> columns={this.columns}
					testdata-id={"assignlister"}
					menu={contextMenu}
					url='accountrecord/unassigned'
					lines={28}
					ext=''
					ref={(ref) => { this.recordLister = ref }}
					handleselect={(data: AccountRecord[]) => { this.setState({ seletedAccountRecords: data }); }}
					filter={this.state.filterenabled ? this.filter : undefined} />
				{this.renderAssignEditor()}
			</div>
		)
	}
}